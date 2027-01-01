import { onlineManager, QueryClientProvider } from '@tanstack/react-query'
import { RouterProvider, useRouterState } from '@tanstack/react-router'
import type { ReactNode } from 'react'
import { PagePending } from '@/components/layout/page-pending'
import { useSession } from '@/hooks/use-session'
import { sessionMarker } from '@/lib/auth/session'
import { queryClient } from '@/lib/query-client'
import { Appearance } from './appearance'
import { router } from './router'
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

export function AppRouter() {
  const { data, error } = useSession()
  // 首次路由尚未发布时，RouterProvider 还没有可渲染的页面。
  const starting = useRouterState({
    router,
    select: (state) => state.matches.length === 0,
  })
  const canPrefetch = (path: string) =>
    onlineManager.isOnline() &&
    !error &&
    !!data &&
    data.marker === sessionMarker() &&
    !!data.nav.byPath[path]
  return (
    <>
      {starting && <PagePending />}
      <RouterProvider router={router} context={{ canPrefetch }} />
    </>
  )
}
