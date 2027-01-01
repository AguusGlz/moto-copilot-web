import { useQueryClient } from '@tanstack/react-query'
import { useCallback, useEffect, useMemo, useReducer, useRef, type ReactNode } from 'react'
import { ApiError, NETWORK, toApiError } from '../../../shared/api/problem'
import { sendMessage, stopMessage } from '../api/chatApi'
import { conversationsQuery, messagesQuery } from '../api/queries'
import { withAnswer } from '../model/history'
import { chatReducer, initialChatState, type ChatAction, type ChatState } from '../model/reducer'
import type { ChatMessage, OutgoingMessage } from '../model/types'
import { ChatStreamContext } from './chatStreamContext'

/** Tells the Stop button apart from closing the application. */
const STOPPED = 'stopped'

type States = Partial<Record<string, ChatState>>

function statesReducer(states: States, [id, action]: [string, ChatAction]): States {
  return { ...states, [id]: chatReducer(states[id] ?? initialChatState, action) }
}

/**
 * The answers in progress, one per conversation.
 *
 * They live above the screens so that switching conversations does not cut the
 * answer, and so the first message can be sent before its screen opens.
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
      // Two quick clicks arrive before the screen updates.
      if (active.current.has(id)) return
      const controller = new AbortController()
      active.current.set(id, controller)
      dispatch([id, { type: 'send', message }])

      const { queryKey } = messagesQuery(id)
      let text = ''
      const save = async (answer: Pick<ChatMessage, 'id' | 'status'>) => {
        // A history request already on its way would overwrite this answer.
        await queryClient.cancelQueries({ queryKey })
        queryClient.setQueryData(queryKey, (history: ChatMessage[] | undefined) =>
          history ? withAnswer(history, message, { ...answer, content: text }) : history,
        )
      }

      try {
        let completed = false
        for await (const event of sendMessage(id, message, controller.signal)) {
          if (event.type === 'run.started') {
            // The first message gives the conversation its title.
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
            // Whatever happens next, a cut or a click on Stop, no longer changes it.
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
          // Without confirmation, the server may not have saved it yet.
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
