import type { components } from '../../../shared/api/schema'

type Schemas = components['schemas']

export type Conversation = Schemas['ConversationOut']
export type ChatMessage = Schemas['MessageOut']

/** OpenAPI describes the data of each event, but not its name. */
export type ChatEvent =
  | { type: 'run.started'; data: Schemas['RunStarted'] }
  | { type: 'message.delta'; data: Schemas['MessageDelta'] }
  | { type: 'message.completed'; data: Schemas['MessageCompleted'] }
  | { type: 'run.failed'; data: Schemas['RunFailed'] }

/** User message. Retrying with the same identifier does not duplicate it. */
export interface OutgoingMessage {
  clientMessageId: string
  content: string
}
