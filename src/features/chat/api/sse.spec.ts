import { expect, test } from 'vitest'
import type { ChatEvent } from '../model/types'
import { parseSse } from './sse'

const delta = (text: string) => `event: message.delta\ndata: ${JSON.stringify({ text })}\n\n`
const encode = (text: string) => new TextEncoder().encode(text)

async function parse(...packets: Uint8Array[]): Promise<ChatEvent[]> {
  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      packets.forEach((packet) => {
        controller.enqueue(packet)
      })
      controller.close()
    },
  })
  const events: ChatEvent[] = []
  for await (const event of parseSse(stream)) events.push(event)
  return events
}

const texts = (events: ChatEvent[]) =>
  events.map((event) => (event.type === 'message.delta' ? event.data.text : event.type))

test('joins an event split in two packets', async () => {
  const bytes = encode(delta('Hello'))
  expect(texts(await parse(bytes.slice(0, 20), bytes.slice(20)))).toEqual(['Hello'])
})

test('does not break an ñ cut between two bytes', async () => {
  const bytes = encode(delta('año'))
  const middle = bytes.indexOf(0xc3) + 1
  expect(texts(await parse(bytes.slice(0, middle), bytes.slice(middle)))).toEqual(['año'])
})

test('separates two events in the same packet', async () => {
  expect(texts(await parse(encode(delta('One') + delta('two'))))).toEqual(['One', 'two'])
})

test('ignores events it does not know', async () => {
  const unknown = 'event: agent.finished\ndata: {}\n\n'
  expect(texts(await parse(encode(unknown + ': ping\n\n' + delta('Hello'))))).toEqual(['Hello'])
})
