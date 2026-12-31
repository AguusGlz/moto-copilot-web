import { http, HttpResponse } from 'msw'
import { setupServer } from 'msw/node'
import type { ChatEvent, ChatMessage, Conversation } from '../features/chat/model/types'

export const server = setupServer()

export const CONVERSATION_ID = '11111111-1111-4111-8111-111111111111'

export const conversation = (values: Partial<Conversation> = {}): Conversation => ({
  id: CONVERSATION_ID,
  title: 'A question about the KTM',
  created_at: '2026-12-28T10:00:00Z',
  updated_at: '2026-12-28T10:00:00Z',
  ...values,
})

export const chatMessage = (values: Partial<ChatMessage> = {}): ChatMessage => ({
  id: crypto.randomUUID(),
  role: 'user',
  content: 'Hello',
  status: 'complete',
  client_message_id: null,
  created_at: '2026-12-28T10:00:00Z',
  ...values,
})

export const problem = (code: string, status: number) => HttpResponse.json({ code }, { status })

export const started: ChatEvent = { type: 'run.started', data: { run_id: 'r1' } }
export const delta = (text: string): ChatEvent => ({ type: 'message.delta', data: { text } })
export const completed: ChatEvent = {
  type: 'message.completed',
  data: { message_id: 'a1', outcome: 'answered', sources: [] },
}

/** SSE response that the test drives step by step. */
export function openStream() {
  const stream = new TransformStream<Uint8Array, Uint8Array>()
  const writer = stream.writable.getWriter()
  return {
    response: () =>
      new HttpResponse(stream.readable, { headers: { 'Content-Type': 'text/event-stream' } }),
    send: async (...events: ChatEvent[]) => {
      for (const { type, data } of events) {
        const text = `event: ${type}\ndata: ${JSON.stringify(data)}\n\n`
        await writer.write(new TextEncoder().encode(text))
      }
    },
    close: () => writer.close(),
    breakConnection: () => writer.abort(new Error('red')),
  }
}

/** Minimal stateful API: what is sent to it appears in the history. */
export function mockApi(messages: ChatMessage[] = [], conversations = [conversation()]) {
  server.use(
    http.get('/v1/conversations', () => HttpResponse.json(conversations)),
    http.post('/v1/conversations', () => HttpResponse.json(conversation(), { status: 201 })),
    http.get('/v1/conversations/:id/messages', () => HttpResponse.json(messages)),
  )
}

/** Records the messages sent and replies to each with the given response. */
export function onSend(...responses: (() => Response)[]) {
  const sent: { client_message_id: string; agent: string; content: string }[] = []
  server.use(
    http.post('/v1/conversations/:id/messages', async ({ request }) => {
      sent.push((await request.json()) as (typeof sent)[number])
      const respond = responses[sent.length - 1]
      if (!respond) throw new Error('One message too many was sent')
      return respond()
    }),
  )
  return sent
}

/** Records the stop requests. */
export function onStop(respond: () => Response = () => new HttpResponse(null, { status: 204 })) {
  const stopped: string[] = []
  server.use(
    http.post('/v1/conversations/:id/messages/stop', async ({ request }) => {
      stopped.push(((await request.json()) as { client_message_id: string }).client_message_id)
      return respond()
    }),
  )
  return stopped
}
