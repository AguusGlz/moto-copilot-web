import { act, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { delay, http, HttpResponse } from 'msw'
import { expect, test } from 'vitest'
import {
  chatMessage,
  completed,
  conversation,
  CONVERSATION_ID,
  delta,
  mockApi,
  onSend,
  openStream,
  problem,
  server,
  started,
} from '../test/server'
import { App } from './App'

function open(path: string) {
  window.history.replaceState(null, '', path)
  render(<App />)
}

const input = () => screen.getByRole('textbox', { name: 'Your message' })

test('una pregunta de ejemplo crea la conversación, la abre y muestra la respuesta', async () => {
  mockApi()
  const stream = openStream()
  const sent = onSend(stream.response)
  open('/')
  await userEvent.click(screen.getByRole('button', { name: /How often should I change the oil\?/ }))

  expect(await screen.findByRole('button', { name: 'Stop' })).toBeVisible()
  expect(window.location.pathname).toBe(`/c/${CONVERSATION_ID}`)
  await act(() => stream.send(started, delta('Depende.')))
  expect(await screen.findByText('Depende.')).toBeVisible()
  // La API ya tiene el intercambio cuando la pantalla lo vuelve a pedir.
  mockApi([
    chatMessage({
      content: 'How often should I change the oil?',
      client_message_id: sent[0]?.client_message_id ?? null,
    }),
    chatMessage({ id: 'a1', role: 'assistant', content: 'Depende.' }),
  ])
  await act(async () => {
    await stream.send(completed)
    await stream.close()
  })
  expect(await screen.findByRole('button', { name: 'Send' })).toBeVisible()
  expect(sent).toMatchObject([{ content: 'How often should I change the oil?' }])
})

test('si no se puede crear la conversación, avisa y conserva el texto', async () => {
  mockApi([], [])
  server.use(http.post('/v1/conversations', () => problem('STORAGE_UNAVAILABLE', 503)))
  open('/')
  await userEvent.type(input(), 'Hola{Enter}')
  expect(await screen.findByRole('alert')).toHaveTextContent("I couldn't send your message")
  expect(input()).toHaveValue('Hola')
})

test('al recargar una conversación se ven su título, su historial y cuál está activa', async () => {
  mockApi([
    chatMessage({ content: '¿Qué tal la KTM?' }),
    chatMessage({ role: 'assistant', content: 'Es ágil.' }),
  ])
  open(`/c/${CONVERSATION_ID}`)
  expect(await screen.findByText('Es ágil.')).toBeVisible()
  expect(screen.getByRole('heading', { level: 1, name: 'Consulta sobre la KTM' })).toBeVisible()
  const list = screen.getByRole('navigation', { name: 'Conversations' })
  expect(within(list).getByRole('link', { name: 'Consulta sobre la KTM' })).toHaveAttribute(
    'aria-current',
    'page',
  )
})

test('cambiar de conversación no corta la respuesta', async () => {
  const other = '22222222-2222-4222-8222-222222222222'
  mockApi([], [conversation(), conversation({ id: other, title: 'Otra' })])
  const stream = openStream()
  onSend(stream.response)
  open(`/c/${CONVERSATION_ID}`)
  await waitFor(() => {
    expect(screen.queryByText('Loading the conversation')).not.toBeInTheDocument()
  })
  await userEvent.type(input(), 'Hola{Enter}')
  await act(() => stream.send(started, delta('Uno ')))
  await userEvent.click(screen.getByRole('link', { name: 'Otra' }))
  await waitFor(() => {
    expect(screen.queryByText('Uno')).not.toBeInTheDocument()
  })
  await act(() => stream.send(delta('dos')))
  await userEvent.click(screen.getByRole('link', { name: 'Consulta sobre la KTM' }))
  expect(await screen.findByText('Uno dos')).toBeVisible()
})

test('una conversación que no existe ofrece empezar otra', async () => {
  mockApi()
  server.use(
    http.get('/v1/conversations/:id/messages', () => problem('CONVERSATION_NOT_FOUND', 404)),
  )
  open(`/c/${CONVERSATION_ID}`)
  expect(await screen.findByText("I couldn't find that conversation.")).toBeVisible()
  await userEvent.click(screen.getByRole('link', { name: 'Start a new one' }))
  expect(
    screen.getByRole('heading', {
      level: 2,
      name: 'What do you want to know about your next motorcycle?',
    }),
  ).toBeVisible()
})

test('si falla la lista, se puede volver a pedir', async () => {
  mockApi()
  let failures = 1
  server.use(
    http.get('/v1/conversations', () =>
      failures-- > 0 ? problem('UNAUTHENTICATED', 401) : HttpResponse.json([conversation()]),
    ),
  )
  open('/')
  await userEvent.click(await screen.findByRole('button', { name: 'Retry' }))
  expect(await screen.findByRole('link', { name: 'Consulta sobre la KTM' })).toBeVisible()
})

test('abrir otra conversación mientras se crea una no cambia de pantalla', async () => {
  const other = '22222222-2222-4222-8222-222222222222'
  mockApi([], [conversation({ id: other, title: 'Otra' })])
  const sent = onSend(openStream().response)
  server.use(
    http.post('/v1/conversations', async () => {
      await delay(100)
      return HttpResponse.json(conversation(), { status: 201 })
    }),
  )
  open('/')
  const link = await screen.findByRole('link', { name: 'Otra' })
  await userEvent.click(screen.getByRole('button', { name: /the oil/ }))
  await userEvent.click(link)
  // El mensaje se envía igual.
  await waitFor(() => {
    expect(sent).toHaveLength(1)
  })
  expect(window.location.pathname).toBe(`/c/${other}`)
})

test('un mensaje que falló sigue a la vista al enviar otro', async () => {
  mockApi()
  const stream = openStream()
  onSend(() => HttpResponse.error(), stream.response)
  open(`/c/${CONVERSATION_ID}`)
  await waitFor(() => {
    expect(screen.queryByText('Loading the conversation')).not.toBeInTheDocument()
  })
  await userEvent.type(input(), 'Primero{Enter}')
  expect(await screen.findByText('The connection was lost.')).toBeVisible()
  await userEvent.type(input(), 'Segundo{Enter}')
  await act(() => stream.send(started, delta('Uno'), completed))
  expect(await screen.findByRole('button', { name: 'Send' })).toBeVisible()
  expect(screen.getByText('Primero')).toBeVisible()
  expect(screen.getByText('Not sent')).toBeVisible()
})

test('fuera de tema propone preguntas, y elegir una sigue la conversación', async () => {
  const reply = 'I can only help with motorcycles.'
  mockApi([
    chatMessage({ content: 'Give me a fried egg recipe' }),
    chatMessage({ role: 'assistant', content: reply, status: 'off_topic' }),
  ])
  const sent = onSend(openStream().response)
  open(`/c/${CONVERSATION_ID}`)
  expect(await screen.findByText(reply)).toBeVisible()
  const question = 'Which motorcycle suits me?'
  await userEvent.click(screen.getByRole('button', { name: question }))
  await waitFor(() => {
    expect(sent.map((m) => m.content)).toEqual([question])
  })
  // La pregunta quedó como mensaje y los botones se fueron.
  expect(screen.getByText(question)).toBeVisible()
  expect(screen.queryByRole('button', { name: question })).not.toBeInTheDocument()
})
