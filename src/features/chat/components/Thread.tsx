import { useMemo, useRef } from 'react'
import { Button } from '../../../shared/ui/Button'
import { useStickToBottom } from '../hooks/useStickToBottom'
import { errorNotice } from '../model/errors'
import { before } from '../model/history'
import type { ChatState } from '../model/reducer'
import type { ChatMessage } from '../model/types'
import { Message } from './Message'
import { OffTopicExamples } from './OffTopicExamples'

interface ThreadProps {
  history: ChatMessage[]
  state: ChatState
  onRetry: () => void
  onAsk: (question: string) => void
}

export function Thread({ history, state, onRetry, onAsk }: ThreadProps) {
  const { status, message, text, errorCode, answer, abandoned } = state
  const shown = useMemo(() => before(history, message), [history, message])
  // Si la API llegó a guardarlo, ya está en el historial.
  const unsent = abandoned.filter(
    (m) => !history.some((saved) => saved.client_message_id === m.clientMessageId),
  )
  const scrollRef = useRef<HTMLDivElement>(null)
  const { onScroll } = useStickToBottom(
    scrollRef,
    `${String(shown.length)}-${String(text.length)}-${status}`,
    message?.clientMessageId,
  )
  // Solo en el último mensaje: después de seguir la charla ya no hacen falta.
  const offTopic = !message && !unsent.length && shown.at(-1)?.status === 'off_topic'
  const notice = errorNotice(errorCode)

  return (
    <div
      ref={scrollRef}
      onScroll={onScroll}
      data-testid="thread"
      className="min-h-0 flex-1 overflow-y-auto px-6 py-7 max-[760px]:px-4 max-[760px]:py-5"
    >
      <div className="mx-auto max-w-190">
        {shown.map((m) => (
          <Message key={m.id} role={m.role} content={m.content} stopped={m.status === 'stopped'} />
        ))}
        {offTopic && <OffTopicExamples onAsk={onAsk} />}
        {unsent.map((m) => (
          <div key={m.clientMessageId}>
            <Message role="user" content={m.content} />
            <p className="-mt-5 mb-6.5 text-right text-[15px] text-soft">No se envió</p>
          </div>
        ))}
        {message && <Message role="user" content={message.content} />}
        {text && <Message role="assistant" content={text} />}
        {status === 'sending' && (
          <p aria-hidden className="mb-6.5 text-soft">
            Pensando la respuesta
          </p>
        )}
        {status === 'error' && (
          <div
            role="alert"
            className="mb-6.5 flex flex-wrap items-center gap-3 rounded-[10px] border border-red px-3.5 py-2.5"
          >
            <p className="flex-1">{notice.text}</p>
            {notice.canRetry && <Button onClick={onRetry}>Reintentar</Button>}
          </div>
        )}
      </div>
      {/* Se anuncia que empezó y la respuesta terminada, no cada palabra. */}
      <p role="status" className="sr-only">
        {status === 'sending' || status === 'streaming'
          ? 'Moto Copilot está respondiendo'
          : answer && `Respuesta: ${answer}`}
      </p>
    </div>
  )
}
