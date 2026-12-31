import { ApiError, type RequestOptions, request } from '@/lib/http/client'
import { checkSession, getToken, renewToken, session } from './session'

type AuthOptions = Omit<RequestOptions, 'token'>
export function authenticated(
  path: string,
  options: AuthOptions & { result: 'message' },
): Promise<string>
export function authenticated(
  path: string,
  options: AuthOptions & { result: 'blob' },
): Promise<Blob>
export function authenticated<T = unknown>(
  path: string,
  options?: AuthOptions & { result?: undefined },
): Promise<T>
export async function authenticated(path: string, options: AuthOptions = {}) {
  const { marker } = session.getState()
  if (!marker) throw new ApiError('请重新登录', 401)
  checkSession(marker)
  const reading = !options.method || options.method === 'GET'
  // 已在续期时，新请求等待同一份凭证。恢复登录由读取触发。
  let token = getToken(marker)
  if (typeof token !== 'string') {
    if (!token && !reading) throw new ApiError('请重新登录', 401)
    token = await (token ?? renewToken(marker))
    checkSession(marker)
  }

  let result: unknown
  try {
    result = await request(path, { ...options, token })
  } catch (error) {
    checkSession(marker)
    if (
      !(error instanceof ApiError && error.status === 401) ||
      options.signal?.aborted
    )
      throw error
    const latest = getToken(marker)
    const next = await (latest === token || !latest
      ? renewToken(marker)
      : latest)
    checkSession(marker)
    // 已发出的写请求不自动重放。
    if (!reading) throw error
    result = await request(path, { ...options, token: next })
  }
  checkSession(marker)
  return result
}
