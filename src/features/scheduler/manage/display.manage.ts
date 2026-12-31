import cronstrue from 'cronstrue'
import 'cronstrue/locales/zh_CN'
import type { Schedule } from '@/api/scheduler/manage'
import { units } from './schema.manage'
export function describeCron(expression: string) {
  if (!expression.trim()) return '—'
  try {
    return cronstrue.toString(expression, {
      locale: 'zh_CN',
      use24HourTimeFormat: true,
    })
  } catch {
    return `Cron ${expression}`
  }
}

export function scheduleType(type: number) {
  return type === 0 ? '固定间隔' : type === 1 ? 'Cron' : String(type)
}

export function periodLabel(row: Schedule) {
  if (row.type === 1) return row.crontab
  const { interval_every: count, interval_period: unit } = row
  return row.type === 0 && count != null && unit
    ? `${count} ${units[unit] ?? unit}`
    : '—'
}
