import { isLosslessNumber, parse, stringify } from 'lossless-json'
import { z } from 'zod/mini'
import type { Schedule, ScheduleInput } from '@/api/scheduler/manage'
export const units: Record<string, string> = {
  days: '天',
  hours: '小时',
  minutes: '分钟',
  seconds: '秒',
  microseconds: '微秒',
}

export function scheduleFormValues(row?: Schedule) {
  return {
    name: row?.name ?? '',
    task: row?.task ?? '',
    type: row?.type ?? 0,
    interval_every: String(row?.interval_every ?? 1),
    interval_period: row?.interval_period ?? 'minutes',
    crontab: row?.crontab ?? '* * * * *',
    one_off: row?.one_off ?? false,
    args: stringify(row?.args ?? []) ?? '[]',
    kwargs: stringify(row?.kwargs ?? {}) ?? '{}',
    start_time: row?.start_time?.replace(' ', 'T') ?? '',
    expiry:
      row?.expire_seconds != null
        ? 'seconds'
        : row?.expire_time
          ? 'until'
          : 'none',
    expire_time: row?.expire_time?.replace(' ', 'T') ?? '',
    expire_seconds: String(row?.expire_seconds ?? ''),
    queue: row?.queue ?? '',
    exchange: row?.exchange ?? '',
    routing_key: row?.routing_key ?? '',
    remark: row?.remark ?? '',
  }
}

const parseJson = z.transform((value: string, ctx) => {
  try {
    return parse(value)
  } catch {
    ctx.issues.push({
      code: 'custom',
      input: value,
      message: '请使用有效的 JSON 参数',
    })
    return z.NEVER
  }
})
export const taskArguments = z.object({
  args: z.pipe(
    z.transform((s: string) => s || '[]'),
    z.pipe(parseJson, z.array(z.unknown(), { error: '位置参数应为数组' })),
  ),
  kwargs: z.pipe(
    z.transform((s: string) => s || '{}'),
    z.pipe(
      parseJson,
      z.custom<Record<string, unknown>>(
        (value) =>
          value !== null &&
          typeof value === 'object' &&
          !Array.isArray(value) &&
          !isLosslessNumber(value),
        { error: '关键字参数应为对象' },
      ),
    ),
  ),
})
export function scheduleInput(
  values: ReturnType<typeof scheduleFormValues>,
): ScheduleInput {
  return {
    name: values.name.trim(),
    task: values.task.trim(),
    type: values.type,
    ...taskArguments.parse(values),
    one_off: values.one_off,
    interval_every: values.type === 0 ? Number(values.interval_every) : null,
    interval_period: values.type === 0 ? values.interval_period : null,
    crontab: values.type === 1 ? values.crontab.trim() : '* * * * *',
    start_time: values.start_time || null,
    expire_time: values.expiry === 'until' ? values.expire_time : null,
    expire_seconds:
      values.expiry === 'seconds' ? Number(values.expire_seconds) : null,
    queue: values.queue.trim() || null,
    exchange: values.exchange.trim() || null,
    routing_key: values.routing_key.trim() || null,
    remark: values.remark.trim() || null,
  }
}
