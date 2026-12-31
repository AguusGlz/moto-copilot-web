import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router'
import { ApiError } from '../../../shared/api/problem'
import { Button } from '../../../shared/ui/Button'
import { messagesQuery } from '../api/queries'
import { useChatStream } from '../hooks/useChatStream'
import { isBusy } from '../model/reducer'
import { Composer } from './Composer'
import { Thread } from './Thread'

export function ChatPage({ conversationId }: { conversationId: string }) {
  const { data, error, refetch } = useQuery(messagesQuery(conversationId))
  const { state, send, stop, retry } = useChatStream(conversationId)

  if (error && !data) {
    // 422: el identificador de la dirección está mal escrito.
    const missing = error instanceof ApiError && [404, 422].includes(error.status)
    return (
      <div role="alert" className="mx-auto w-full max-w-190 px-6 py-7 max-[760px]:px-4">
        <p className="mb-4">
          {missing ? 'No encontré esa conversación.' : 'No pude cargar la conversación.'}
        </p>
        {missing ? (
          <Link to="/" className="underline underline-offset-4">
            Empezar una nueva
          </Link>
        ) : (
          <Button onClick={() => void refetch()}>Reintentar</Button>
        )}
      </div>
    )
  }

  return (
    <>
      {data ? (
        <Thread history={data} state={state} onRetry={retry} onAsk={send} />
      ) : (
        <p role="status" className="flex-1 px-6 py-7 text-center text-soft">
          Cargando la conversación
        </p>
      )}
      <Composer
        busy={isBusy(state) || !data}
        onSend={(content) => {
          send(content)
          return true
        }}
        {...(isBusy(state) && { onStop: stop })}
      />
    </>
  )
}
