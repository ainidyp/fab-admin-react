import { z } from 'zod/mini'
import { createStore } from 'zustand/vanilla'
import { ApiError, request } from '@/lib/http/client'

export const credentials = z.object({
  access_token: z.string().check(z.minLength(1)),
  session_uuid: z.string(),
})

const key = 'fba-admin.session'
export const sessionMarker = () => localStorage.getItem(key)

type Credentials = {
  marker: string | null
  token?: string
  id?: string
}

// 只持久化会话标记。凭证随标签页释放。
export const session = createStore<Credentials>(() => ({
  marker: typeof localStorage === 'undefined' ? null : sessionMarker(),
}))

export function acceptToken(token: string, id?: string) {
  const marker = crypto.randomUUID?.() ?? String(Date.now())
  localStorage.setItem(key, marker)
  session.setState({ marker, token, id }, true)
}

export function forgetSession() {
  localStorage.removeItem(key)
  session.setState({ marker: null }, true)
}

export function syncSession(event: StorageEvent) {
  if (event.key !== key && event.key !== null) return
  const marker = sessionMarker()
  if (marker !== session.getState().marker) session.setState({ marker }, true)
}

// FBA 续期会轮换 HttpOnly Cookie，跨标签页串行处理凭证变更。
export function withCookie<T>(run: () => Promise<T>) {
  return navigator.locks
    ? navigator.locks.request('fba-admin.auth', run)
    : run()
}

export function checkSession(marker: string | null) {
  if (marker !== sessionMarker() || marker !== session.getState().marker)
    throw new DOMException('会话已切换', 'AbortError')
}

let pending: { marker: string; promise: Promise<string> } | undefined

export function renewToken(marker: string) {
  if (pending?.marker === marker) return pending.promise
  const promise = withCookie(async () => {
    checkSession(marker)
    try {
      const data = await request('/auth/refresh', { method: 'POST' })
      checkSession(marker)
      const { access_token: token, session_uuid: id } = credentials.parse(data)
      session.setState({ marker, token, id }, true)
      return token
    } catch (error) {
      checkSession(marker)
      if (
        error instanceof ApiError &&
        [400, 401, 403, 404].includes(error.status)
      )
        forgetSession()
      throw error
    }
  }).finally(() => {
    if (pending?.promise === promise) pending = undefined
  })
  pending = { marker, promise }
  return promise
}

export function getToken(marker: string) {
  if (pending?.marker === marker) return pending.promise
  return session.getState().token
}
