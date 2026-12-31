import { useQueryClient } from '@tanstack/react-query'
import { useCallback, useEffect, useMemo, useReducer, useRef, type ReactNode } from 'react'
import { ApiError, NETWORK, toApiError } from '../../../shared/api/problem'
import { sendMessage, stopMessage } from '../api/chatApi'
import { conversationsQuery, messagesQuery } from '../api/queries'
import { withAnswer } from '../model/history'
import { chatReducer, initialChatState, type ChatAction, type ChatState } from '../model/reducer'
import type { ChatMessage, OutgoingMessage } from '../model/types'
import { ChatStreamContext } from './chatStreamContext'

/** Distingue el botón Detener de cerrar la aplicación. */
const STOPPED = 'stopped'

type States = Partial<Record<string, ChatState>>

function statesReducer(states: States, [id, action]: [string, ChatAction]): States {
  return { ...states, [id]: chatReducer(states[id] ?? initialChatState, action) }
}

/**
 * Las respuestas en curso, una por conversación.
 *
 * Viven por encima de las pantallas para que cambiar de conversación no corte la
 * respuesta, y para poder enviar el primer mensaje antes de abrir su pantalla.
 */
export function ChatStreamProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient()
  const [states, dispatch] = useReducer(statesReducer, {})
  const active = useRef(new Map<string, AbortController>())

  useEffect(() => {
    const controllers = active.current
    return () => {
      controllers.forEach((controller) => {
        controller.abort()
      })
    }
  }, [])

  const run = useCallback(
    async (id: string, message: OutgoingMessage) => {
      // Dos clics seguidos llegan antes de que la pantalla se actualice.
      if (active.current.has(id)) return
      const controller = new AbortController()
      active.current.set(id, controller)
      dispatch([id, { type: 'send', message }])

      const { queryKey } = messagesQuery(id)
      let text = ''
      const save = async (answer: Pick<ChatMessage, 'id' | 'status'>) => {
        // Un pedido del historial que venía de antes pisaría esta respuesta.
        await queryClient.cancelQueries({ queryKey })
        queryClient.setQueryData(queryKey, (history: ChatMessage[] | undefined) =>
          history ? withAnswer(history, message, { ...answer, content: text }) : history,
        )
      }

      try {
        let completed = false
        for await (const event of sendMessage(id, message, controller.signal)) {
          if (event.type === 'run.started') {
            // El primer mensaje le da el título a la conversación.
            void queryClient.invalidateQueries(conversationsQuery)
          } else if (event.type === 'message.delta') {
            text += event.data.text
            dispatch([id, { type: 'receive', text: event.data.text }])
          } else if (event.type === 'message.completed') {
            const { message_id, outcome } = event.data
            await save({
              id: message_id,
              status: outcome === 'off_topic' ? 'off_topic' : 'complete',
            })
            completed = true
            // Lo que pase después, un corte o un clic en Detener, ya no la cambia.
            break
          } else {
            throw new ApiError(event.data.code)
          }
        }
        if (!completed) throw new ApiError(NETWORK)
        dispatch([id, { type: 'complete' }])
        void queryClient.invalidateQueries({ queryKey })
      } catch (error) {
        if (controller.signal.aborted && controller.signal.reason !== STOPPED) return
        if (controller.signal.aborted) {
          await save({ id: `stopped-${message.clientMessageId}`, status: 'stopped' })
          const confirmed = await stopMessage(id, message).then(
            () => true,
            () => false,
          )
          dispatch([id, { type: 'stop' }])
          // Sin confirmación, el servidor puede no haberlo guardado aún.
          if (confirmed || !queryClient.getQueryData(queryKey)) {
            void queryClient.invalidateQueries({ queryKey })
          }
        } else {
          dispatch([id, { type: 'fail', code: toApiError(error).code }])
          void queryClient.invalidateQueries({ queryKey })
        }
      } finally {
        active.current.delete(id)
      }
    },
    [queryClient],
  )

  const value = useMemo(
    () => ({
      states,
      start: (id: string, message: OutgoingMessage) => void run(id, message),
      stop: (id: string) => {
        active.current.get(id)?.abort(STOPPED)
      },
    }),
    [states, run],
  )

  return <ChatStreamContext value={value}>{children}</ChatStreamContext>
}
