import { useQuery } from '@tanstack/react-query'
import { Navigate, Route, Routes, useParams } from 'react-router'
import { ChatPage, ConversationList, conversationsQuery, HomePage } from '../features/chat'
import { Layout } from './Layout'

export function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/c/:id" element={<Chat />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}

function Home() {
  return (
    <Layout title="Nueva conversación" sidebar={<ConversationList />}>
      <HomePage />
    </Layout>
  )
}

function Chat() {
  const { id = '' } = useParams()
  const { data } = useQuery(conversationsQuery)
  const title = data?.find((conversation) => conversation.id === id)?.title ?? 'Conversación'
  return (
    <Layout title={title} sidebar={<ConversationList />}>
      {/* Con `key`, cada conversación tiene su propio borrador y posición. */}
      <ChatPage key={id} conversationId={id} />
    </Layout>
  )
}
