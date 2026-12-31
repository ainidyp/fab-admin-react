import { queryOptions } from '@tanstack/react-query'
import {
  isLosslessNumber,
  isSafeNumber,
  LosslessNumber,
  stringify,
} from 'lossless-json'
import { z } from 'zod/mini'
import { authenticated } from '@/lib/auth/request'
import { type Id, idSchema, pageOf, pageTotal } from '@/lib/http/schema'
import { paginationFields, searchText } from '@/utils/search'

export const schedulesKey = ['schedulers'] as const
export const scheduleListKey = [...schedulesKey, 'list'] as const
const text = z.nullish(z.string())
export const scheduleSchema = z.object({
  id: z.pipe(
    z.transform((id: unknown) => (isLosslessNumber(id) ? id.toString() : id)),
    idSchema,
  ),
  name: z.string(),
  status: z.number(),
  type: z.number(),
  task: text,
  interval_every: z.nullish(z.number()),
  interval_period: text,
  crontab: z._default(z.string(), '* * * * *'),
  total_run_count: z.number(),
  last_run_time: text,
  args: z.optional(z.unknown()),
  kwargs: z.optional(z.unknown()),
  one_off: z._default(z.boolean(), false),
  queue: text,
  exchange: text,
  routing_key: text,
  start_time: text,
  expire_time: text,
  expire_seconds: z.nullish(z.number()),
  remark: text,
})
export type Schedule = z.infer<typeof scheduleSchema>

export const scheduleSearch = z.object({
  ...paginationFields,
  name: searchText,
  type: searchText,
})
const schedules = pageOf(scheduleSchema)
const registered = z.array(z.object({ name: z.string(), task: z.string() }))
export async function listSchedules(
  params: z.infer<typeof scheduleSearch>,
  signal: AbortSignal,
) {
  return schedules.parse(
    await authenticated('/schedulers', {
      params,
      signal,
      parseReviver: (_key, value: unknown, ctx) =>
        typeof value === 'number' && ctx?.source && !isSafeNumber(ctx.source)
          ? new LosslessNumber(ctx.source)
          : value,
    }),
  )
}
export async function registeredTasks(signal: AbortSignal) {
  return registered.parse(await authenticated('/tasks/registered', { signal }))
}
export type ScheduleInput = {
  name: string
  task: string
  type: number
  args: unknown[]
  kwargs: Record<string, unknown>
  one_off: boolean
  interval_every: number | null
  interval_period: string | null
  crontab: string
  start_time: string | null
  expire_time: string | null
  expire_seconds: number | null
  queue: string | null
  exchange: string | null
  routing_key: string | null
  remark: string | null
}
export const createSchedule = (data: ScheduleInput) =>
  authenticated('/schedulers', { method: 'POST', data: stringify(data) })
export const updateSchedule = (id: Id, data: ScheduleInput) =>
  authenticated(`/schedulers/${id}`, { method: 'PUT', data: stringify(data) })
export const setScheduleStatus = (id: Id) =>
  authenticated(`/schedulers/${id}/status`, { method: 'PUT' })
export const runSchedule = (id: Id) =>
  authenticated(`/schedulers/${id}/execute`, { method: 'POST' })
export const deleteSchedule = (id: Id) =>
  authenticated(`/schedulers/${id}`, { method: 'DELETE' })

export const schedulesTotal = queryOptions({
  queryKey: [...schedulesKey, 'summary'],
  queryFn: async ({ signal }) =>
    pageTotal.parse(
      await authenticated('/schedulers', {
        params: { page: 1, size: 1 },
        signal,
      }),
    ).total,
})
