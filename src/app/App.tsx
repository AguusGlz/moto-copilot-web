import { QueryClientProvider } from '@tanstack/react-query'
import { useState } from 'react'
import { BrowserRouter } from 'react-router'
import { ChatStreamProvider } from '../features/chat'
import { createQueryClient } from '../shared/api/queryClient'
import { AppRoutes } from './routes'

export function App() {
  const [queryClient] = useState(createQueryClient)
  return (
    <QueryClientProvider client={queryClient}>
      <ChatStreamProvider>
        <BrowserRouter>
          <AppRoutes />
        </BrowserRouter>
      </ChatStreamProvider>
    </QueryClientProvider>
  )
}
