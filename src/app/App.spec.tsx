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

const input = () => screen.getByRole('textbox', { name: 'Tu mensaje' })

test('una pregunta de ejemplo crea la conversación, la abre y muestra la respuesta', async () => {
  mockApi()
  const stream = openStream()
  const sent = onSend(stream.response)
  open('/')
  await userEvent.click(screen.getByRole('button', { name: /¿Cada cuánto le cambio el aceite\?/ }))

  expect(await screen.findByRole('button', { name: 'Detener' })).toBeVisible()
  expect(window.location.pathname).toBe(`/c/${CONVERSATION_ID}`)
  await act(() => stream.send(started, delta('Depende.')))
  expect(await screen.findByText('Depende.')).toBeVisible()
  // La API ya tiene el intercambio cuando la pantalla lo vuelve a pedir.
  mockApi([
    chatMessage({
      content: '¿Cada cuánto le cambio el aceite?',
      client_message_id: sent[0]?.client_message_id ?? null,
    }),
    chatMessage({ id: 'a1', role: 'assistant', content: 'Depende.' }),
  ])
  await act(async () => {
    await stream.send(completed)
    await stream.close()
  })
  expect(await screen.findByRole('button', { name: 'Enviar' })).toBeVisible()
  expect(sent).toMatchObject([{ content: '¿Cada cuánto le cambio el aceite?' }])
})

test('si no se puede crear la conversación, avisa y conserva el texto', async () => {
  mockApi([], [])
  server.use(http.post('/v1/conversations', () => problem('STORAGE_UNAVAILABLE', 503)))
  open('/')
  await userEvent.type(input(), 'Hola{Enter}')
  expect(await screen.findByRole('alert')).toHaveTextContent('No pude enviar tu mensaje')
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
  const list = screen.getByRole('navigation', { name: 'Conversaciones' })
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
    expect(screen.queryByText('Cargando la conversación')).not.toBeInTheDocument()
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
  expect(await screen.findByText('No encontré esa conversación.')).toBeVisible()
  await userEvent.click(screen.getByRole('link', { name: 'Empezar una nueva' }))
  expect(
    screen.getByRole('heading', { level: 2, name: '¿Qué querés saber de tu próxima moto?' }),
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
  await userEvent.click(await screen.findByRole('button', { name: 'Reintentar' }))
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
  await userEvent.click(screen.getByRole('button', { name: /aceite/ }))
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
    expect(screen.queryByText('Cargando la conversación')).not.toBeInTheDocument()
  })
  await userEvent.type(input(), 'Primero{Enter}')
  expect(await screen.findByText('Se cortó la conexión.')).toBeVisible()
  await userEvent.type(input(), 'Segundo{Enter}')
  await act(() => stream.send(started, delta('Uno'), completed))
  expect(await screen.findByRole('button', { name: 'Enviar' })).toBeVisible()
  expect(screen.getByText('Primero')).toBeVisible()
  expect(screen.getByText('No se envió')).toBeVisible()
})

test('fuera de tema propone preguntas, y elegir una sigue la conversación', async () => {
  const reply = 'Solo puedo ayudarte con motos.'
  mockApi([
    chatMessage({ content: 'Dame la receta del huevo frito' }),
    chatMessage({ role: 'assistant', content: reply, status: 'off_topic' }),
  ])
  const sent = onSend(openStream().response)
  open(`/c/${CONVERSATION_ID}`)
  expect(await screen.findByText(reply)).toBeVisible()
  const question = '¿Qué moto me conviene?'
  await userEvent.click(screen.getByRole('button', { name: question }))
  await waitFor(() => {
    expect(sent.map((m) => m.content)).toEqual([question])
  })
  // La pregunta quedó como mensaje y los botones se fueron.
  expect(screen.getByText(question)).toBeVisible()
  expect(screen.queryByRole('button', { name: question })).not.toBeInTheDocument()
})
