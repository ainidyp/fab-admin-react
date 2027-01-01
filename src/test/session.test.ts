import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { logout } from '@/api/auth/session'
import { updateRole } from '@/api/system/role'
import { bindSessionChanges } from '@/app/session-lifecycle'
import { authenticated } from '@/lib/auth/request'
import { acceptToken, sessionMarker } from '@/lib/auth/session'
import * as http from '@/lib/http/client'
import { queryClient } from '@/lib/query-client'

const storage = new Map<string, string>()
beforeEach(() => {
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => storage.get(key) ?? null,
    setItem: (key: string, v: string) => storage.set(key, v),
    removeItem: (key: string) => storage.delete(key),
  })
  vi.stubGlobal('navigator', {})
  acceptToken('first')
})
afterEach(() => {
  queryClient.clear()
  storage.clear()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

test.each([200, 401])('身份切换后不应用旧账号的 %i 写入结果', async (code) => {
  let finish = () => {}
  const pending = new Promise<void>((resolve) => {
    finish = resolve
  })
  const fetch = vi.spyOn(http, 'request').mockImplementation(async () => {
    await pending
    if (code === 401) throw new http.ApiError('已失效', 401)
    return null
  })
  const invalidate = vi.spyOn(queryClient, 'invalidateQueries')
  const saved = updateRole(7, {
    name: '原角色',
    status: 1,
    is_filter_scopes: true,
  })
  acceptToken('second')
  const next = sessionMarker()
  finish()
  await expect(saved).rejects.toMatchObject({ name: 'AbortError' })
  expect(fetch).toHaveBeenCalledTimes(1)
  expect(invalidate).not.toHaveBeenCalled()
  expect(sessionMarker()).toBe(next)
})

test('等待退出期间另一标签切换身份，不能注销新会话', async () => {
  const fetch = vi.spyOn(http, 'request').mockResolvedValue(undefined)
  const pending = logout()
  acceptToken('another')
  const next = sessionMarker()
  await pending
  expect(fetch).not.toHaveBeenCalled()
  expect(sessionMarker()).toBe(next)
})

test('并发读取的 401 共用续期，成功后各自重试一次', async () => {
  const fetch = vi
    .spyOn(http, 'request')
    .mockImplementation(async (path, opts) => {
      if (path === '/auth/refresh')
        return { access_token: 'new', session_uuid: 'a' }
      if (opts?.token === 'first') throw new http.ApiError('已失效', 401)
      return path
    })
  expect(await Promise.all([authenticated('/a'), authenticated('/b')])).toEqual(
    ['/a', '/b'],
  )
  expect(fetch.mock.calls.filter(([p]) => p === '/auth/refresh')).toHaveLength(
    1,
  )
  expect(fetch).toHaveBeenCalledTimes(5)
  for (const path of ['/a', '/b'])
    expect(fetch.mock.calls.filter(([p]) => p === path)).toHaveLength(2)
})

test('在线状态跟随当前登录并在退出时释放连接', async () => {
  vi.stubGlobal('window', new EventTarget())
  const unbind = bindSessionChanges()
  const disconnect = vi.fn()
  const io = vi.fn(() => ({ disconnect, on: vi.fn() }))
  vi.doMock('socket.io-client', () => ({ io }))
  vi.spyOn(http, 'request').mockResolvedValue(null)
  try {
    acceptToken('first', 'session-a')
    await vi.dynamicImportSettled()
    expect(io).toHaveBeenCalledWith('/ws', {
      path: '/ws/socket.io',
      auth: { token: 'first', session_uuid: 'session-a' },
    })
    acceptToken('another', 'session-b')
    await vi.dynamicImportSettled()
    expect(disconnect).toHaveBeenCalledTimes(1)
    expect(io).toHaveBeenCalledTimes(2)
    await logout()
    expect(disconnect).toHaveBeenCalledTimes(2)
  } finally {
    unbind()
    vi.doUnmock('socket.io-client')
  }
})

test('续期中的新写入等待凭证，只发送一次', async () => {
  let complete!: () => void
  const pending = new Promise<void>((resolve) => {
    complete = resolve
  })
  const fetch = vi
    .spyOn(http, 'request')
    .mockImplementation(async (path, options) => {
      if (path === '/auth/refresh') {
        await pending
        return { access_token: 'updated', session_uuid: 'a' }
      }
      if (options?.token === 'first') throw new http.ApiError('失效', 401)
      return options?.token
    })
  const reading = authenticated('/read')
  await vi.waitFor(() =>
    expect(fetch).toHaveBeenCalledWith('/auth/refresh', { method: 'POST' }),
  )
  const writing = authenticated('/write', { method: 'POST' })
  complete()
  expect(await Promise.all([reading, writing])).toEqual(['updated', 'updated'])
  expect(fetch.mock.calls.filter(([path]) => path === '/write')).toHaveLength(1)
})

test('迟到的退出事件不清除新会话', async () => {
  const events = new EventTarget()
  vi.stubGlobal('window', events)
  const unbind = bindSessionChanges()
  const oldValue = sessionMarker()
  acceptToken('second')
  const req = vi.spyOn(http, 'request').mockResolvedValue(null)
  try {
    events.dispatchEvent(
      Object.assign(new Event('storage'), {
        key: 'fba-admin.session',
        oldValue,
        newValue: null,
      }),
    )
    await authenticated('/test')
    expect(req).toHaveBeenCalledWith('/test', { token: 'second' })
  } finally {
    unbind()
  }
})

test('账号切换后丢弃前一个会话尚未完成的续期', async () => {
  let finish = () => {}
  const renew = new Promise<unknown>((resolve) => {
    finish = () => resolve({ access_token: 'old', session_uuid: 'old-id' })
  })
  const req = vi
    .spyOn(http, 'request')
    .mockImplementation(async (path, options) => {
      if (path === '/auth/refresh') return renew
      if (options?.token === 'first') throw new http.ApiError('已过期', 401)
      return options?.token
    })
  const old = authenticated('/private')
  await vi.waitFor(() =>
    expect(req).toHaveBeenCalledWith('/auth/refresh', { method: 'POST' }),
  )
  acceptToken('second')
  finish()
  await expect(old).rejects.toMatchObject({ name: 'AbortError' })
  await expect(authenticated('/private')).resolves.toBe('second')
  expect(req).toHaveBeenCalledTimes(3)
})

test('续期后读取仍返回 401 时停止重试', async () => {
  const req = vi.spyOn(http, 'request').mockImplementation(async (path) => {
    if (path === '/auth/refresh')
      return { access_token: 'new', session_uuid: 'id' }
    throw new http.ApiError('已过期', 401)
  })
  await expect(authenticated('/private')).rejects.toMatchObject({ status: 401 })
  expect(req.mock.calls.map(([path]) => path)).toEqual([
    '/private',
    '/auth/refresh',
    '/private',
  ])
})

test.each([
  [401, undefined],
  [403, undefined],
  [500, 'old'],
  [0, 'old'],
] as const)(
  '刷新返回 %i 时仅撤下被拒绝查询的旧数据',
  async (status, expected) => {
    const queryKey = ['protected']
    const error = new http.ApiError('读取失败', status)
    queryClient.setQueryData(queryKey, 'old')
    queryClient.setQueryData(['other'], 'unrelated')
    await expect(
      queryClient.fetchQuery({
        queryKey,
        staleTime: 0,
        queryFn: vi.fn().mockRejectedValue(error),
      }),
    ).rejects.toBe(error)

    expect(queryClient.getQueryState(queryKey)?.error).toBe(error)
    expect(queryClient.getQueryData(queryKey)).toBe(expected)
    expect(queryClient.getQueryData(['other'])).toBe('unrelated')
  },
)
