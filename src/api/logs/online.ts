import { z } from 'zod/mini'
import { authenticated } from '@/lib/auth/request'
import type { Id } from '@/lib/http/schema'
import { searchText } from '@/utils/search'

export type SessionRow = {
  id: Id
  session_uuid: string
  username: string
  nickname: string
  ip: string
  device: string
  browser: string
  os: string
  last_login_time: string
  expire_time: string
  status: number
}
export const onlineSearch = z.object({ username: searchText })
export function listSessions(
  params: z.infer<typeof onlineSearch>,
  signal: AbortSignal,
) {
  return authenticated<SessionRow[]>('/monitors/sessions', { params, signal })
}
export const disconnect = ({
  id,
  session_uuid,
}: {
  id: Id
  session_uuid: string
}) =>
  authenticated(`/monitors/sessions/${id}`, {
    method: 'DELETE',
    params: { session_uuid },
  })

export const sessionsKey = ['sessions'] as const
