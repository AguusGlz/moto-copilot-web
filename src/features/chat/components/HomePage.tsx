import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useEffect, useRef } from 'react'
import { useNavigate } from 'react-router'
import { createConversation } from '../api/chatApi'
import { conversationsQuery, messagesQuery } from '../api/queries'
import { newMessage, useChatStreams } from '../hooks/useChatStream'
import type { Conversation } from '../model/types'
import { Composer } from './Composer'
import { EmptyState } from './EmptyState'

/** The conversation is created with the first message, so none are left empty. */
export function HomePage() {
  const queryClient = useQueryClient()
  const navigate = useNavigate()
  const { start } = useChatStreams()
  const creating = useRef(false)
  const open = useRef(false)
  useEffect(() => {
    open.current = true
    return () => {
      open.current = false
    }
  }, [])

  const { mutate, isPending, isError } = useMutation<Conversation, Error, string>({
    mutationFn: createConversation,
    onSuccess: async ({ id }, content) => {
      queryClient.setQueryData(messagesQuery(id).queryKey, [])
      void queryClient.invalidateQueries(conversationsQuery)
      start(id, newMessage(content))
      // If the user opened another conversation meanwhile, they stay there.
      if (open.current) await navigate(`/c/${id}`)
    },
    onSettled: () => {
      creating.current = false
    },
  })

  const ask = (content: string) => {
    if (creating.current) return false
    creating.current = true
    mutate(content)
    // The text stays until the conversation opens, in case creating it fails.
    return false
  }

  return (
    <>
      <div className="min-h-0 flex-1 overflow-y-auto px-6 py-7 max-[760px]:px-4 max-[760px]:py-5">
        <EmptyState onAsk={ask} />
        {isError && (
          <p role="alert" className="mx-auto mt-5 max-w-225 text-red">
            I couldn&apos;t send your message. Try again.
          </p>
        )}
      </div>
      <Composer busy={isPending} onSend={ask} />
    </>
  )
}
