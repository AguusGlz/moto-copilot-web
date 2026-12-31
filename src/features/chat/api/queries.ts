import { queryOptions } from '@tanstack/react-query'
import { listConversations, listMessages } from './chatApi'

export const conversationsQuery = queryOptions({
  queryKey: ['conversations'],
  queryFn: ({ signal }) => listConversations(signal),
})

export const messagesQuery = (conversationId: string) =>
  queryOptions({
    queryKey: ['messages', conversationId],
    queryFn: ({ signal }) => listMessages(conversationId, signal),
  })
