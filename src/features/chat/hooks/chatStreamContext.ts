import { createContext } from 'react'
import type { ChatState } from '../model/reducer'
import type { OutgoingMessage } from '../model/types'

export interface ChatStreams {
  states: Partial<Record<string, ChatState>>
  start: (conversationId: string, message: OutgoingMessage) => void
  stop: (conversationId: string) => void
}

export const ChatStreamContext = createContext<ChatStreams | null>(null)
