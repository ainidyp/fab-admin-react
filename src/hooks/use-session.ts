import { createContext, useContext } from 'react'
import type { Account } from '@/api/auth/identity'
import type { Navigation } from '@/navigation/menu'

type Identity = {
  marker: string
  user: Account
  admin: boolean
  sessionId?: string
  codes: string[]
  nav: Navigation
}
export type SessionState = {
  data: Identity | null
  isPending: boolean
  error: Error | null
  fetchStatus: 'idle' | 'paused' | 'fetching'
  refetch: () => void
}
export const SessionContext = createContext<SessionState | null>(null)
export function useSession() {
  const context = useContext(SessionContext)
  if (!context) throw new Error('缺少会话上下文')
  return context
}

export function usePermissions() {
  const { data } = useSession()
  return {
    admin: data?.admin ?? false,
    can: (code: string) =>
      Boolean(
        data?.user.is_superuser ||
          (data?.user.is_staff && data.codes.includes(code)),
      ),
    user: data?.user,
    sessionId: data?.sessionId,
  }
}
