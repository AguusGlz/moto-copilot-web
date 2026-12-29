import type { ChatMessage, OutgoingMessage } from './types'

/**
 * El historial hasta un mensaje, sin incluirlo.
 *
 * Mientras se responde, el servidor ya guardó el mensaje: sin esto se vería dos
 * veces, una por el historial y otra por la respuesta en curso.
 */
export function before(history: ChatMessage[], message: OutgoingMessage | null): ChatMessage[] {
  if (!message) return history
  const index = history.findIndex((m) => m.client_message_id === message.clientMessageId)
  return index === -1 ? history : history.slice(0, index)
}

/** Suma al historial un mensaje y su respuesta, sin esperar a pedirlo de nuevo. */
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
