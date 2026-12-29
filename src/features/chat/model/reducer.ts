import type { OutgoingMessage } from './types'

export interface ChatState {
  status: 'idle' | 'sending' | 'streaming' | 'error'
  /** El mensaje en curso o el que falló. Los terminados pasan al historial. */
  message: OutgoingMessage | null
  /** Lo que se recibió de la respuesta. */
  text: string
  errorCode: string | null
  /** Última respuesta terminada, para que la anuncie el lector de pantalla. */
  answer: string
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
}

export function chatReducer(state: ChatState, action: ChatAction): ChatState {
  switch (action.type) {
    case 'send':
      return { ...initialChatState, status: 'sending', message: action.message }
    case 'receive':
      return { ...state, status: 'streaming', text: state.text + action.text }
    case 'complete':
      return { ...initialChatState, answer: state.text }
    case 'stop':
      return initialChatState
    case 'fail':
      return { ...state, status: 'error', errorCode: action.code }
  }
}

export function isBusy(state: ChatState): boolean {
  return state.status === 'sending' || state.status === 'streaming'
}
