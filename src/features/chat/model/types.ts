import type { components } from '../../../shared/api/schema'

type Schemas = components['schemas']

export type Conversation = Schemas['ConversationOut']
export type ChatMessage = Schemas['MessageOut']

/** OpenAPI describe los datos de cada evento, pero no su nombre. */
export type ChatEvent =
  | { type: 'run.started'; data: Schemas['RunStarted'] }
  | { type: 'message.delta'; data: Schemas['MessageDelta'] }
  | { type: 'message.completed'; data: Schemas['MessageCompleted'] }
  | { type: 'run.failed'; data: Schemas['RunFailed'] }

/** Mensaje del usuario. Reintentar con el mismo identificador no lo duplica. */
export interface OutgoingMessage {
  clientMessageId: string
  content: string
}
