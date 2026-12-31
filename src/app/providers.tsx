import { QueryClientProvider } from '@tanstack/react-query'
import type { ReactNode } from 'react'
import { queryClient } from '@/lib/query-client'
import { Appearance } from './appearance'
import { SessionProvider } from './session-provider'

export function AppProviders({ children }: { children: ReactNode }) {
  return (
    <QueryClientProvider client={queryClient}>
      <Appearance>
        <SessionProvider>{children}</SessionProvider>
      </Appearance>
    </QueryClientProvider>
  )
}
