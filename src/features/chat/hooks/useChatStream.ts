import { use } from 'react'
import { initialChatState, type ChatState } from '../model/reducer'
import type { OutgoingMessage } from '../model/types'
import { ChatStreamContext, type ChatStreams } from './chatStreamContext'

export function useChatStreams(): ChatStreams {
  const streams = use(ChatStreamContext)
  if (!streams) throw new Error('ChatStreamProvider is missing')
  return streams
}

interface ChatStream {
  state: ChatState
  send: (content: string) => void
  stop: () => void
  retry: () => void
}

export function useChatStream(conversationId: string): ChatStream {
  const { states, start, stop } = useChatStreams()
  const state = states[conversationId] ?? initialChatState
  return {
    state,
    send: (content) => {
      start(conversationId, newMessage(content))
    },
    stop: () => {
      stop(conversationId)
    },
    retry: () => {
      if (!state.message) return
      // Si la conversación siguió sin ese mensaje, hay que enviarlo como uno nuevo.
      const superseded = state.errorCode === 'MESSAGE_SUPERSEDED'
      start(conversationId, superseded ? newMessage(state.message.content) : state.message)
    },
  }
}

export function newMessage(content: string): OutgoingMessage {
  return { clientMessageId: crypto.randomUUID(), content: content.trim() }
}
