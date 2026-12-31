import type { Socket } from 'socket.io-client'
import { sessionsKey } from '@/api/logs/online'
import { session, syncSession } from '@/lib/auth/session'
import { queryClient } from '@/lib/query-client'

export function bindSessionChanges() {
  let socket: Socket | undefined
  let active = true

  function connect() {
    socket?.disconnect()
    socket = undefined
    const current = session.getState()
    const { token, id } = current
    if (!token || !id) return
    void import('socket.io-client').then(({ io }) => {
      if (!active || session.getState() !== current) return
      socket = io('/ws', {
        path: '/ws/socket.io',
        auth: { token, session_uuid: id },
      })
      socket.on('connect', () => {
        void queryClient.invalidateQueries({ queryKey: sessionsKey })
      })
    })
  }

  const unsubscribe = session.subscribe((state, previous) => {
    if (state.marker !== previous.marker) queryClient.clear()
    connect()
  })
  window.addEventListener('storage', syncSession)
  connect()
  return () => {
    active = false
    unsubscribe()
    window.removeEventListener('storage', syncSession)
    socket?.disconnect()
  }
}
