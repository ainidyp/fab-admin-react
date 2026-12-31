import { z } from 'zod/mini'
import { authenticated } from '@/lib/auth/request'
import { type Id, idSchema, pageOf } from '@/lib/http/schema'
import { paginationFields, searchText } from '@/utils/search'

export const recordsKey = ['task-results'] as const
export const recordSearch = z.object({
  ...paginationFields,
  name: searchText,
  task_id: searchText,
})
const text = z.nullish(z.string())
const recordSchema = z.object({
  id: idSchema,
  task_id: z.string(),
  name: text,
  status: z.string(),
  queue: text,
  worker: text,
  date_done: text,
  retries: z.nullish(z.number()),
  result: z.optional(z.unknown()),
  args: z.optional(z.unknown()),
  kwargs: z.optional(z.unknown()),
  traceback: text,
})
export type RecordRow = z.infer<typeof recordSchema>

const response = pageOf(recordSchema)
export async function listRecords(
  params: z.infer<typeof recordSearch>,
  signal: AbortSignal,
) {
  return response.parse(
    await authenticated('/task-results', { params, signal }),
  )
}
export const removeRecords = (ids: Id[]) =>
  authenticated('/task-results', { method: 'DELETE', data: { pks: ids } })
export const revokeTask = (taskId: string) =>
  authenticated(`/tasks/${encodeURIComponent(taskId)}/cancel`, {
    method: 'DELETE',
  })
