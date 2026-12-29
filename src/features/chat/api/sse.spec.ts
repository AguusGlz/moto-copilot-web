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

test('une un evento partido en dos paquetes', async () => {
  const bytes = encode(delta('Hola'))
  expect(texts(await parse(bytes.slice(0, 20), bytes.slice(20)))).toEqual(['Hola'])
})

test('no rompe una ñ cortada entre dos bytes', async () => {
  const bytes = encode(delta('año'))
  const middle = bytes.indexOf(0xc3) + 1
  expect(texts(await parse(bytes.slice(0, middle), bytes.slice(middle)))).toEqual(['año'])
})

test('separa dos eventos de un mismo paquete', async () => {
  expect(texts(await parse(encode(delta('Uno') + delta('dos'))))).toEqual(['Uno', 'dos'])
})

test('ignora los eventos que no conoce', async () => {
  const unknown = 'event: agent.finished\ndata: {}\n\n'
  expect(texts(await parse(encode(unknown + ': ping\n\n' + delta('Hola'))))).toEqual(['Hola'])
})
