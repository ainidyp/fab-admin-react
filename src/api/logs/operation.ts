import { queryOptions } from '@tanstack/react-query'
import { z } from 'zod/mini'
import { authenticated } from '@/lib/auth/request'
import { type Id, idSchema, pageOf } from '@/lib/http/schema'
import { paginationFields, searchText } from '@/utils/search'

export const operationLogsKey = ['operation-logs'] as const
export const operationSearch = z.object({
  ...paginationFields,
  username: searchText,
  ip: searchText,
  status: searchText,
})
const text = z.nullish(z.string())
const operationSchema = z.object({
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

  opera_time: z.string(),
  title: z.string(),
  method: z.string(),
  path: z.string(),
  code: z.union([z.string(), z.number()]),
  trace_id: z.string(),
  cost_time: z.number(),
  args: z.optional(z.unknown()),
})

export type Log = z.infer<typeof operationSchema>
const response = pageOf(operationSchema)
export async function getLogs(
  params: z.infer<typeof operationSearch>,
  signal: AbortSignal,
) {
  return response.parse(await authenticated('/logs/opera', { params, signal }))
}
export const removeLogs = (ids: Id[]) =>
  authenticated('/logs/opera', { method: 'DELETE', data: { pks: ids } })
export const clearLogs = () =>
  authenticated('/logs/opera/all', { method: 'DELETE' })

const recent = z.object({
  items: z.array(
    z.pick(operationSchema, {
      id: true,
      username: true,
      title: true,
      opera_time: true,
      status: true,
      cost_time: true,
    }),
  ),
})

export const recentOperations = queryOptions({
  queryKey: [...operationLogsKey, 'recent'],
  queryFn: async ({ signal }) =>
    recent.parse(
      await authenticated('/logs/opera', {
        params: { page: 1, size: 8 },
        signal,
      }),
    ).items,
})
