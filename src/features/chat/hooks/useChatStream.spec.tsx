import { QueryClientProvider } from '@tanstack/react-query'
import { act, renderHook, waitFor } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import type { ReactNode } from 'react'
import { expect, test } from 'vitest'
import { createQueryClient } from '../../../shared/api/queryClient'
import {
  chatMessage,
  completed,
  CONVERSATION_ID,
  delta,
  mockApi,
  onSend,
  onStop,
  openStream,
  problem,
  server,
  started,
} from '../../../test/server'
import { messagesQuery } from '../api/queries'
import { errorNotice } from '../model/errors'
import type { ChatMessage } from '../model/types'
import { ChatStreamProvider } from './ChatStreamProvider'
import { useChatStream } from './useChatStream'

function setup(history: ChatMessage[] = []) {
  mockApi(history)
  const queryClient = createQueryClient()
  queryClient.setQueryData(messagesQuery(CONVERSATION_ID).queryKey, history)
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>
      <ChatStreamProvider>{children}</ChatStreamProvider>
    </QueryClientProvider>
  )
  const { result } = renderHook(() => useChatStream(CONVERSATION_ID), { wrapper })
  return {
    chat: () => result.current,
    saved: () => queryClient.getQueryData(messagesQuery(CONVERSATION_ID).queryKey) ?? [],
  }
}

test('muestra la respuesta a medida que llega y la pasa al historial', async () => {
  const { chat, saved } = setup([chatMessage({ content: 'Anterior' })])
  const stream = openStream()
  const sent = onSend(stream.response)

  act(() => {
    chat().send('  Hola ')
  })
  expect(chat().state.status).toBe('sending')
  await act(() => stream.send(started, delta('Uno '), delta('dos')))
  await waitFor(() => {
    expect(chat().state).toMatchObject({ status: 'streaming', text: 'Uno dos' })
  })
  await act(async () => {
    await stream.send(completed)
    await stream.close()
  })
  await waitFor(() => {
    expect(chat().state).toMatchObject({ status: 'idle', message: null, answer: 'Uno dos' })
  })
  expect(sent).toMatchObject([{ agent: 'auto', content: 'Hola' }])
  expect(saved().map((m) => m.content)).toEqual(['Anterior', 'Hola', 'Uno dos'])
})

test('dos envíos seguidos mandan un solo mensaje', async () => {
  const { chat } = setup()
  const sent = onSend(openStream().response)
  act(() => {
    chat().send('Hola')
    chat().send('Hola')
  })
  await waitFor(() => {
    expect(sent).toHaveLength(1)
  })
})

test('un 409 pide esperar a que termine la respuesta', async () => {
  const { chat } = setup()
  onSend(() => problem('RUN_IN_PROGRESS', 409))
  act(() => {
    chat().send('Hola')
  })
  await waitFor(() => {
    expect(chat().state.status).toBe('error')
  })
  expect(errorNotice(chat().state.errorCode).text).toBe('Esperá a que termine la respuesta.')
})

test.each([
  ['se corta la conexión', (s: ReturnType<typeof openStream>) => s.breakConnection()],
  ['la respuesta termina sin cierre', (s: ReturnType<typeof openStream>) => s.close()],
])('si %s, no queda cargando y conserva lo recibido', async (_, interrupt) => {
  const { chat } = setup()
  const stream = openStream()
  onSend(stream.response)
  act(() => {
    chat().send('Hola')
  })
  await act(() => stream.send(started, delta('Uno')))
  await waitFor(() => {
    expect(chat().state.text).toBe('Uno')
  })
  await act(() => interrupt(stream))
  await waitFor(() => {
    expect(chat().state).toMatchObject({ status: 'error', errorCode: 'NETWORK', text: 'Uno' })
  })
})

test('reintentar manda el mismo identificador', async () => {
  const { chat } = setup()
  const stream = openStream()
  const sent = onSend(() => problem('LLM_UNAVAILABLE', 503), stream.response)
  act(() => {
    chat().send('Hola')
  })
  await waitFor(() => {
    expect(chat().state.status).toBe('error')
  })
  act(() => {
    chat().retry()
  })
  await waitFor(() => {
    expect(sent).toHaveLength(2)
  })
  expect(sent[1]).toEqual(sent[0])
})

test('un mensaje que quedó atrás se reintenta como uno nuevo', async () => {
  const { chat } = setup()
  const sent = onSend(() => problem('MESSAGE_SUPERSEDED', 409), openStream().response)
  act(() => {
    chat().send('Hola')
  })
  await waitFor(() => {
    expect(chat().state.status).toBe('error')
  })
  act(() => {
    chat().retry()
  })
  await waitFor(() => {
    expect(sent).toHaveLength(2)
  })
  expect(sent[1]?.content).toBe('Hola')
  expect(sent[1]?.client_message_id).not.toBe(sent[0]?.client_message_id)
})

test('detener avisa a la API y conserva lo recibido', async () => {
  const { chat, saved } = setup()
  const stream = openStream()
  const sent = onSend(stream.response)
  const stopped = onStop(() => problem('INTERNAL_ERROR', 500))
  act(() => {
    chat().send('Hola')
  })
  await act(() => stream.send(started, delta('Uno')))
  await waitFor(() => {
    expect(chat().state.text).toBe('Uno')
  })
  act(() => {
    chat().stop()
  })
  await waitFor(() => {
    expect(chat().state.status).toBe('idle')
  })
  expect(stopped).toEqual([sent[0]?.client_message_id])
  // Aunque el aviso falle, no se pierde lo que se leyó.
  expect(saved().map((m) => [m.content, m.status])).toEqual([
    ['Hola', 'complete'],
    ['Uno', 'stopped'],
  ])
})

test('al confirmarse, muestra lo que guardó la API', async () => {
  const { chat, saved } = setup()
  const stream = openStream()
  onSend(stream.response)
  onStop()
  act(() => {
    chat().send('Hola')
  })
  await act(() => stream.send(started, delta('Uno')))
  await waitFor(() => {
    expect(chat().state.text).toBe('Uno')
  })
  server.use(
    http.get('/v1/conversations/:id/messages', () =>
      HttpResponse.json([
        chatMessage({ content: 'Hola' }),
        chatMessage({ role: 'assistant', content: 'Uno dos', status: 'stopped' }),
      ]),
    ),
  )
  act(() => {
    chat().stop()
  })
  await waitFor(() => {
    expect(chat().state.status).toBe('idle')
  })
  expect(saved().at(-1)?.status).toBe('stopped')
})

test('detener cuando ya terminó no la marca como detenida', async () => {
  const { chat, saved } = setup()
  const stream = openStream()
  onSend(stream.response)
  act(() => {
    chat().send('Hola')
  })
  // La conexión sigue abierta después del último evento.
  await act(() => stream.send(started, delta('Uno'), completed))
  await waitFor(() => {
    expect(saved()).toHaveLength(2)
  })
  act(() => {
    chat().stop()
  })
  await waitFor(() => {
    expect(chat().state.status).toBe('idle')
  })
  expect(chat().state.answer).toBe('Uno')
})
