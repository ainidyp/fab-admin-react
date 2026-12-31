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

export function periodLabel(row: Schedule) {
  if (row.type === 1) return describeCron(row.crontab ?? '')
  const unit = row.interval_period
  return row.interval_every && unit
    ? `每 ${row.interval_every} ${units[unit] ?? unit}`
    : '—'
}
