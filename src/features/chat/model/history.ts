import type { ChatMessage, OutgoingMessage } from './types'

/**
 * The history up to a message, not including it.
 *
 * While it is being answered, the server has already saved the message: without
 * this it would show twice, from the history and from the answer in progress.
 */
export function before(history: ChatMessage[], message: OutgoingMessage | null): ChatMessage[] {
  if (!message) return history
  const index = history.findIndex((m) => m.client_message_id === message.clientMessageId)
  return index === -1 ? history : history.slice(0, index)
}

/** Adds a message and its answer to the history, without requesting it again. */
export function withAnswer(
  history: ChatMessage[],
  message: OutgoingMessage,
  answer: Pick<ChatMessage, 'id' | 'content' | 'status'>,
): ChatMessage[] {
  const created_at = new Date().toISOString()
  const question: ChatMessage = {
    id: message.clientMessageId,
    role: 'user',
    content: message.content,
    status: 'complete',
    client_message_id: message.clientMessageId,
    created_at,
  }
  const reply: ChatMessage = { ...answer, role: 'assistant', client_message_id: null, created_at }
  return [...before(history, message), question, ...(answer.content.trim() ? [reply] : [])]
}
