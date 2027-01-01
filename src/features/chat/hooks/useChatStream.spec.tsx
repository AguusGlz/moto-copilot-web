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

test('shows the answer as it arrives and moves it to the history', async () => {
  const { chat, saved } = setup([chatMessage({ content: 'Earlier' })])
  const stream = openStream()
  const sent = onSend(stream.response)

  act(() => {
    chat().send('  Hello ')
  })
  expect(chat().state.status).toBe('sending')
  await act(() => stream.send(started, delta('One '), delta('two')))
  await waitFor(() => {
    expect(chat().state).toMatchObject({ status: 'streaming', text: 'One two' })
  })
  await act(async () => {
    await stream.send(completed)
    await stream.close()
  })
  await waitFor(() => {
    expect(chat().state).toMatchObject({ status: 'idle', message: null, answer: 'One two' })
  })
  expect(sent).toMatchObject([{ agent: 'auto', content: 'Hello' }])
  expect(saved().map((m) => m.content)).toEqual(['Earlier', 'Hello', 'One two'])
})

test('two sends in a row send a single message', async () => {
  const { chat } = setup()
  const sent = onSend(openStream().response)
  act(() => {
    chat().send('Hello')
    chat().send('Hello')
  })
  await waitFor(() => {
    expect(sent).toHaveLength(1)
  })
})

test('a 409 asks to wait for the answer to finish', async () => {
  const { chat } = setup()
  onSend(() => problem('RUN_IN_PROGRESS', 409))
  act(() => {
    chat().send('Hello')
  })
  await waitFor(() => {
    expect(chat().state.status).toBe('error')
  })
  expect(errorNotice(chat().state.errorCode).text).toBe('Wait for the answer to finish.')
})

test.each([
  ['the connection drops', (s: ReturnType<typeof openStream>) => s.breakConnection()],
  ['the answer ends without closing', (s: ReturnType<typeof openStream>) => s.close()],
])('if %s, it does not keep loading and keeps what arrived', async (_, interrupt) => {
  const { chat } = setup()
  const stream = openStream()
  onSend(stream.response)
  act(() => {
    chat().send('Hello')
  })
  await act(() => stream.send(started, delta('One')))
  await waitFor(() => {
    expect(chat().state.text).toBe('One')
  })
  await act(() => interrupt(stream))
  await waitFor(() => {
    expect(chat().state).toMatchObject({ status: 'error', errorCode: 'NETWORK', text: 'One' })
  })
})

test('retrying sends the same identifier', async () => {
  const { chat } = setup()
  const stream = openStream()
  const sent = onSend(() => problem('LLM_UNAVAILABLE', 503), stream.response)
  act(() => {
    chat().send('Hello')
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

test('a message left behind is retried as a new one', async () => {
  const { chat } = setup()
  const sent = onSend(() => problem('MESSAGE_SUPERSEDED', 409), openStream().response)
  act(() => {
    chat().send('Hello')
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
  expect(sent[1]?.content).toBe('Hello')
  expect(sent[1]?.client_message_id).not.toBe(sent[0]?.client_message_id)
})

test('stopping tells the API and keeps what arrived', async () => {
  const { chat, saved } = setup()
  const stream = openStream()
  const sent = onSend(stream.response)
  const stopped = onStop(() => problem('INTERNAL_ERROR', 500))
  act(() => {
    chat().send('Hello')
  })
  await act(() => stream.send(started, delta('One')))
  await waitFor(() => {
    expect(chat().state.text).toBe('One')
  })
  act(() => {
    chat().stop()
  })
  await waitFor(() => {
    expect(chat().state.status).toBe('idle')
  })
  expect(stopped).toEqual([sent[0]?.client_message_id])
  // Even if the notice fails, what was read is not lost.
  expect(saved().map((m) => [m.content, m.status])).toEqual([
    ['Hello', 'complete'],
    ['One', 'stopped'],
  ])
})

test('once confirmed, it shows what the API saved', async () => {
  const { chat, saved } = setup()
  const stream = openStream()
  onSend(stream.response)
  onStop()
  act(() => {
    chat().send('Hello')
  })
  await act(() => stream.send(started, delta('One')))
  await waitFor(() => {
    expect(chat().state.text).toBe('One')
  })
  server.use(
    http.get('/v1/conversations/:id/messages', () =>
      HttpResponse.json([
        chatMessage({ content: 'Hello' }),
        chatMessage({ role: 'assistant', content: 'One two', status: 'stopped' }),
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

test('stopping after it finished does not mark it as stopped', async () => {
  const { chat, saved } = setup()
  const stream = openStream()
  onSend(stream.response)
  act(() => {
    chat().send('Hello')
  })
  // The connection stays open after the last event.
  await act(() => stream.send(started, delta('One'), completed))
  await waitFor(() => {
    expect(saved()).toHaveLength(2)
  })
  act(() => {
    chat().stop()
  })
  await waitFor(() => {
    expect(chat().state.status).toBe('idle')
  })
  expect(chat().state.answer).toBe('One')
})
