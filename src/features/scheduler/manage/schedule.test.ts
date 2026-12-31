import { expect, test } from 'vitest'
import { scheduleSchema } from '@/api/scheduler/manage'
import { describeCron, periodLabel } from './display.manage'
import { scheduleFormValues, scheduleInput } from './schema.manage'

test('切换调度和过期方式仅提交当前值，保留其他表单输入', () => {
  const row = scheduleSchema.parse({
    id: 1,
    name: '同步',
    total_run_count: 0,
    one_off: false,
    task: 'sync',
    status: 1,
    type: 1,
    crontab: '0 4 * * *',
    expire_time: '2026-12-31 04:00:00',
    kwargs: { target: '007' },
  })
  const values = scheduleFormValues(row)
  const changed = scheduleInput({
    ...values,
    type: 0,
    expiry: 'seconds',
    expire_seconds: '60',
  })
  expect(changed).toMatchObject({
    interval_every: 1,
    interval_period: 'minutes',
    expire_seconds: 60,
    expire_time: null,
    kwargs: { target: '007' },
  })
  expect(scheduleInput(values)).toMatchObject({
    crontab: '0 4 * * *',
    interval_every: null,
    interval_period: null,
    expire_seconds: null,
    expire_time: '2026-12-31T04:00:00',
  })
})

test('无效的位置参数和关键字参数不能提交', () => {
  const values = scheduleFormValues()
  expect(() => scheduleInput({ ...values, args: '{}' })).toThrow('数组')
  expect(() => scheduleInput({ ...values, kwargs: '[]' })).toThrow('对象')
  expect(() => scheduleInput({ ...values, kwargs: '123' })).toThrow('对象')
  expect(() => scheduleInput({ ...values, kwargs: '{' })).toThrow('JSON')
})

test('调度周期使用中文说明，无法解释时保留 Cron 原文', () => {
  expect(describeCron('0 4 * * *')).toContain('04:00')
  expect(describeCron('*/5 * * * *')).toContain('5 分钟')
  expect(describeCron('0 8 * * 1-5')).toContain('星期一至星期五')
  expect(describeCron('1 * * * *')).toContain('第 1 分钟')
  expect(describeCron('unknown')).toBe('Cron unknown')
})

test('列表保留原始 Cron 或数值和单位，周期说明单独展示', () => {
  const row = scheduleSchema.parse({
    id: 1,
    name: '同步',
    task: 'sync',
    type: 1,
    crontab: '0 8 * * 1-5',
    status: 1,
    total_run_count: 0,
  })
  expect(periodLabel(row)).toBe('0 8 * * 1-5')
  expect(
    periodLabel({
      ...row,
      type: 0,
      interval_every: 5,
      interval_period: 'minutes',
    }),
  ).toBe('5 分钟')
})
