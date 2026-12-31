import { postJson, request } from '../../../shared/api/client'
import { ApiError, UNKNOWN } from '../../../shared/api/problem'
import type { ChatEvent, ChatMessage, Conversation, OutgoingMessage } from '../model/types'
import { parseSse } from './sse'

const CONVERSATIONS = '/v1/conversations'

const messagesPath = (conversationId: string) =>
  `${CONVERSATIONS}/${encodeURIComponent(conversationId)}/messages`

export async function createConversation(): Promise<Conversation> {
  const response = await request(CONVERSATIONS, { method: 'POST' })
  return (await response.json()) as Conversation
}

export async function listConversations(signal: AbortSignal): Promise<Conversation[]> {
  const response = await request(CONVERSATIONS, { signal })
  return (await response.json()) as Conversation[]
}

export async function listMessages(
  conversationId: string,
  signal: AbortSignal,
): Promise<ChatMessage[]> {
  const response = await request(messagesPath(conversationId), { signal })
  return (await response.json()) as ChatMessage[]
}

export async function* sendMessage(
  conversationId: string,
  message: OutgoingMessage,
  signal: AbortSignal,
): AsyncGenerator<ChatEvent> {
  const response = await postJson(
    messagesPath(conversationId),
    { client_message_id: message.clientMessageId, agent: 'auto', content: message.content },
    signal,
  )
  if (!response.body) throw new ApiError(UNKNOWN, response.status)
  yield* parseSse(response.body)
}

/** Más de lo que espera la API para confirmar que guardó lo escrito. */
const STOP_TIMEOUT_MS = 8000

/** Cortar el pedido no alcanza: un proxy puede no avisarle a la API. */
export async function stopMessage(conversationId: string, message: OutgoingMessage): Promise<void> {
  await postJson(
    `${messagesPath(conversationId)}/stop`,
    { client_message_id: message.clientMessageId },
    AbortSignal.timeout(STOP_TIMEOUT_MS),
  )
}
