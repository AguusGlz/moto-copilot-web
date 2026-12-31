import { NETWORK } from '../../../shared/api/problem'

interface ErrorNotice {
  text: string
  canRetry: boolean
}

const NOTICES: Partial<Record<string, ErrorNotice>> = {
  [NETWORK]: { text: 'The connection was lost.', canRetry: true },
  RUN_IN_PROGRESS: { text: 'Wait for the answer to finish.', canRetry: true },
  MESSAGE_SUPERSEDED: { text: 'The conversation went on without this message.', canRetry: true },
  LLM_REFUSED: {
    text: "I can't answer that message. Try another question.",
    canRetry: false,
  },
  CONVERSATION_NOT_FOUND: { text: 'This conversation no longer exists.', canRetry: false },
  VALIDATION_ERROR: { text: 'That message cannot be sent.', canRetry: false },
}

export function errorNotice(code: string | null): ErrorNotice {
  return NOTICES[code ?? ''] ?? { text: "I couldn't answer.", canRetry: true }
}
