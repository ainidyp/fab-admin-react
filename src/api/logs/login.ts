import { queryOptions } from '@tanstack/react-query'
import { z } from 'zod/mini'
import { authenticated } from '@/lib/auth/request'
import { type Id, idSchema, pageOf, pageTotal } from '@/lib/http/schema'
import { paginationFields, searchText } from '@/utils/search'

export const loginLogsKey = ['login-logs'] as const
export const loginSearch = z.object({
  ...paginationFields,
  username: searchText,
  ip: searchText,
  status: searchText,
})
const text = z.nullish(z.string())
const loginSchema = z.object({
  id: idSchema,
  username: text,
  status: z.number(),
  ip: text,
  country: text,
  region: text,
  city: text,
  browser: text,
  os: text,
  device: text,
  msg: text,
  login_time: z.string(),
})

export type Log = z.infer<typeof loginSchema>
const response = pageOf(loginSchema)
export async function getLogs(
  params: z.infer<typeof loginSearch>,
  signal: AbortSignal,
) {
  return response.parse(await authenticated('/logs/login', { params, signal }))
}
export const removeLogs = (ids: Id[]) =>
  authenticated('/logs/login', { method: 'DELETE', data: { pks: ids } })
export const clearLogs = () =>
  authenticated('/logs/login/all', { method: 'DELETE' })

export const loginsTotal = queryOptions({
  queryKey: [...loginLogsKey, 'summary'],
  queryFn: async ({ signal }) =>
    pageTotal.parse(
      await authenticated('/logs/login', {
        params: { page: 1, size: 1 },
        signal,
      }),
    ).total,
})
