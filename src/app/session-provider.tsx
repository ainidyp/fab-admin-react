import { useQuery } from '@tanstack/react-query'
import { type ReactNode, useCallback, useEffect } from 'react'
import { useStore } from 'zustand'
import {
  accountOptions,
  codeOptions,
  sidebarOptions,
} from '@/api/auth/identity'
import { SessionContext } from '@/hooks/use-session'
import { session } from '@/lib/auth/session'
import { readNavigation } from '@/navigation/menu'
import { bindSessionChanges } from './session-lifecycle'

export function SessionProvider({ children }: { children: ReactNode }) {
  useEffect(bindSessionChanges, [])
  const marker = useStore(session, (s) => s.marker)
  const sessionId = useStore(session, (s) => s.id)
  const options = {
    enabled: !!marker,
    staleTime: 5 * 60_000,
    refetchOnWindowFocus: true,
  }
  const user = useQuery({ ...accountOptions(marker), ...options })
  const codes = useQuery({ ...codeOptions(marker), ...options })
  const admin = Boolean(user.data?.is_superuser && user.data.is_staff)
  const sidebar = useQuery({
    ...sidebarOptions(marker),
    ...options,
    select: useCallback(
      (menus: unknown) => readNavigation(menus, admin),
      [admin],
    ),
  })
  const queries = [user, codes, sidebar]
  const failed = queries.find((q) => q.isError)
  const data =
    marker && user.data && codes.data && sidebar.data
      ? {
          marker,
          user: user.data,
          admin,
          codes: codes.data,
          nav: sidebar.data,
          sessionId,
        }
      : null
  return (
    <SessionContext
      value={{
        data,
        isPending: !!marker && !data && !failed,
        error: failed?.error ?? null,
        fetchStatus: queries.some((q) => q.isPaused)
          ? 'paused'
          : queries.some((q) => q.isFetching)
            ? 'fetching'
            : 'idle',
        refetch: () => {
          for (const q of queries) if (q.isError) void q.refetch()
        },
      }}
    >
      {children}
    </SessionContext>
  )
}
