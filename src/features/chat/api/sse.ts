import type { ChatEvent } from '../model/types'

const EVENT_TYPES: readonly string[] = [
  'run.started',
  'message.delta',
  'message.completed',
  'run.failed',
] satisfies ChatEvent['type'][]

/**
 * Reads SSE events from a response.
 *
 * A network packet can bring half an event, several together or a character cut
 * in half. Unknown events are ignored: the API may add new ones.
 */
export async function* parseSse(stream: ReadableStream<Uint8Array>): AsyncGenerator<ChatEvent> {
  const reader = stream.getReader()
  const decoder = new TextDecoder()
  let buffer = ''
  try {
    for (;;) {
      const { done, value } = await reader.read()
      if (done) return
      buffer += decoder.decode(value, { stream: true })
      const blocks = buffer.split('\n\n')
      buffer = blocks.pop() ?? ''
      for (const block of blocks) {
        const event = parseBlock(block)
        if (event) yield event
      }
    }
  } finally {
    // If the reader stops, the request is aborted.
    await reader.cancel().catch(() => undefined)
  }
}

function parseBlock(block: string): ChatEvent | null {
  let type = ''
  let data = ''
  for (const line of block.split('\n')) {
    if (line.startsWith('event: ')) type = line.slice(7)
    if (line.startsWith('data: ')) data = line.slice(6)
  }
  if (!EVENT_TYPES.includes(type)) return null
  return { type, data: JSON.parse(data) as unknown } as ChatEvent
}
