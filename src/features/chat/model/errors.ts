import { NETWORK } from '../../../shared/api/problem'

interface ErrorNotice {
  text: string
  canRetry: boolean
}

const NOTICES: Partial<Record<string, ErrorNotice>> = {
  [NETWORK]: { text: 'Se cortó la conexión.', canRetry: true },
  RUN_IN_PROGRESS: { text: 'Esperá a que termine la respuesta.', canRetry: true },
  MESSAGE_SUPERSEDED: { text: 'La conversación siguió sin este mensaje.', canRetry: true },
  LLM_REFUSED: {
    text: 'No puedo responder ese mensaje. Probá con otra pregunta.',
    canRetry: false,
  },
  CONVERSATION_NOT_FOUND: { text: 'Esta conversación ya no existe.', canRetry: false },
  VALIDATION_ERROR: { text: 'Ese mensaje no se puede enviar.', canRetry: false },
}

export function errorNotice(code: string | null): ErrorNotice {
  return NOTICES[code ?? ''] ?? { text: 'No pude responder.', canRetry: true }
}
