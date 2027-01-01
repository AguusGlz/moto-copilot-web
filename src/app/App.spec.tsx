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

test('an example question creates the conversation, opens it and shows the answer', async () => {
  mockApi()
  const stream = openStream()
  const sent = onSend(stream.response)
  open('/')
  await userEvent.click(screen.getByRole('button', { name: /How often should I change the oil\?/ }))

  expect(await screen.findByRole('button', { name: 'Stop' })).toBeVisible()
  expect(window.location.pathname).toBe(`/c/${CONVERSATION_ID}`)
  await act(() => stream.send(started, delta('It depends.')))
  expect(await screen.findByText('It depends.')).toBeVisible()
  // The API already has the exchange when the screen requests it again.
  mockApi([
    chatMessage({
      content: 'How often should I change the oil?',
      client_message_id: sent[0]?.client_message_id ?? null,
    }),
    chatMessage({ id: 'a1', role: 'assistant', content: 'It depends.' }),
  ])
  await act(async () => {
    await stream.send(completed)
    await stream.close()
  })
  expect(await screen.findByRole('button', { name: 'Send' })).toBeVisible()
  expect(sent).toMatchObject([{ content: 'How often should I change the oil?' }])
})

test('if the conversation cannot be created, it says so and keeps the text', async () => {
  mockApi([], [])
  server.use(http.post('/v1/conversations', () => problem('STORAGE_UNAVAILABLE', 503)))
  open('/')
  await userEvent.type(input(), 'Hello{Enter}')
  expect(await screen.findByRole('alert')).toHaveTextContent("I couldn't send your message")
  expect(input()).toHaveValue('Hello')
})

test('reloading a conversation shows its title, its history and which one is active', async () => {
  mockApi([
    chatMessage({ content: 'How is the KTM?' }),
    chatMessage({ role: 'assistant', content: 'It is agile.' }),
  ])
  open(`/c/${CONVERSATION_ID}`)
  expect(await screen.findByText('It is agile.')).toBeVisible()
  expect(screen.getByRole('heading', { level: 1, name: 'A question about the KTM' })).toBeVisible()
  const list = screen.getByRole('navigation', { name: 'Conversations' })
  expect(within(list).getByRole('link', { name: 'A question about the KTM' })).toHaveAttribute(
    'aria-current',
    'page',
  )
})

test('switching conversations does not cut the answer', async () => {
  const other = '22222222-2222-4222-8222-222222222222'
  mockApi([], [conversation(), conversation({ id: other, title: 'Another' })])
  const stream = openStream()
  onSend(stream.response)
  open(`/c/${CONVERSATION_ID}`)
  await waitFor(() => {
    expect(screen.queryByText('Loading the conversation')).not.toBeInTheDocument()
  })
  await userEvent.type(input(), 'Hello{Enter}')
  await act(() => stream.send(started, delta('One ')))
  await userEvent.click(screen.getByRole('link', { name: 'Another' }))
  await waitFor(() => {
    expect(screen.queryByText('One')).not.toBeInTheDocument()
  })
  await act(() => stream.send(delta('two')))
  await userEvent.click(screen.getByRole('link', { name: 'A question about the KTM' }))
  expect(await screen.findByText('One two')).toBeVisible()
})

test('a missing conversation offers to start another', async () => {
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

test('if the list fails, it can be requested again', async () => {
  mockApi()
  let failures = 1
  server.use(
    http.get('/v1/conversations', () =>
      failures-- > 0 ? problem('UNAUTHENTICATED', 401) : HttpResponse.json([conversation()]),
    ),
  )
  open('/')
  await userEvent.click(await screen.findByRole('button', { name: 'Retry' }))
  expect(await screen.findByRole('link', { name: 'A question about the KTM' })).toBeVisible()
})

test('opening another conversation while one is created does not change screens', async () => {
  const other = '22222222-2222-4222-8222-222222222222'
  mockApi([], [conversation({ id: other, title: 'Another' })])
  const sent = onSend(openStream().response)
  server.use(
    http.post('/v1/conversations', async () => {
      await delay(100)
      return HttpResponse.json(conversation(), { status: 201 })
    }),
  )
  open('/')
  const link = await screen.findByRole('link', { name: 'Another' })
  await userEvent.click(screen.getByRole('button', { name: /the oil/ }))
  await userEvent.click(link)
  // The message is sent anyway.
  await waitFor(() => {
    expect(sent).toHaveLength(1)
  })
  expect(window.location.pathname).toBe(`/c/${other}`)
})

test('a failed message stays in view when another is sent', async () => {
  mockApi()
  const stream = openStream()
  onSend(() => HttpResponse.error(), stream.response)
  open(`/c/${CONVERSATION_ID}`)
  await waitFor(() => {
    expect(screen.queryByText('Loading the conversation')).not.toBeInTheDocument()
  })
  await userEvent.type(input(), 'First{Enter}')
  expect(await screen.findByText('The connection was lost.')).toBeVisible()
  await userEvent.type(input(), 'Second{Enter}')
  await act(() => stream.send(started, delta('One'), completed))
  expect(await screen.findByRole('button', { name: 'Send' })).toBeVisible()
  expect(screen.getByText('First')).toBeVisible()
  expect(screen.getByText('Not sent')).toBeVisible()
})

test('off topic suggests questions, and choosing one continues the conversation', async () => {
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
  // The question became a message and the buttons are gone.
  expect(screen.getByText(question)).toBeVisible()
  expect(screen.queryByRole('button', { name: question })).not.toBeInTheDocument()
})
