import type { OutgoingMessage } from './types'

export interface ChatState {
  status: 'idle' | 'sending' | 'streaming' | 'error'
  /** The message in progress or the one that failed. Finished ones move to the history. */
  message: OutgoingMessage | null
  /** What has been received of the answer. */
  text: string
  errorCode: string | null
  /** Last finished answer, for the screen reader to announce. */
  answer: string
  /** Messages that failed and were left behind when another was sent. */
  abandoned: OutgoingMessage[]
}

export type ChatAction =
  | { type: 'send'; message: OutgoingMessage }
  | { type: 'receive'; text: string }
  | { type: 'complete' }
  | { type: 'stop' }
  | { type: 'fail'; code: string }

export const initialChatState: ChatState = {
  status: 'idle',
  message: null,
  text: '',
  errorCode: null,
  answer: '',
  abandoned: [],
}

export function chatReducer(state: ChatState, action: ChatAction): ChatState {
  switch (action.type) {
    case 'send':
      return {
        ...initialChatState,
        status: 'sending',
        message: action.message,
        abandoned: abandonedBy(state, action.message),
      }
    case 'receive':
      return { ...state, status: 'streaming', text: state.text + action.text }
    case 'complete':
      return { ...initialChatState, answer: state.text, abandoned: state.abandoned }
    case 'stop':
      return { ...initialChatState, abandoned: state.abandoned }
    case 'fail':
      return { ...state, status: 'error', errorCode: action.code }
  }
}

function abandonedBy({ message, abandoned }: ChatState, next: OutgoingMessage) {
  // Retrying, even with another identifier, leaves nothing behind.
  const replaced = message && message.content !== next.content
  return replaced ? [...abandoned, message] : abandoned
}

export function isBusy(state: ChatState): boolean {
  return state.status === 'sending' || state.status === 'streaming'
}
