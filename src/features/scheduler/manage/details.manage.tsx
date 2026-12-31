import { stringify } from 'lossless-json'
import type { Schedule } from '@/api/scheduler/manage'
import { Button } from '@/components/ui/button'
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet'
import { displayTime } from '@/utils/date-time'
import { describeCron, periodLabel, scheduleType } from './display.manage'

export function ScheduleDetails({ row }: { row: Schedule }) {
  return (
    <Sheet>
      <SheetTrigger asChild>
        <Button type="button" variant="ghost" size="sm">
          详情
        </Button>
      </SheetTrigger>
      <SheetContent
        aria-describedby={undefined}
        className="w-full gap-0 sm:max-w-xl"
      >
        <SheetHeader className="border-b pr-12 sm:p-6 sm:pr-12">
          <SheetTitle>任务详情</SheetTitle>
        </SheetHeader>
        <DetailsBody row={row} />
      </SheetContent>
    </Sheet>
  )
}

function DetailsBody({ row }: { row: Schedule }) {
  return (
    <div className="min-h-0 space-y-6 overflow-y-auto p-4 text-sm sm:p-6">
      <section>
        <h3 className="mb-1 font-semibold">基本信息</h3>
        <dl className="detail-list">
          <dt>任务名称</dt>
          <dd>{row.name}</dd>
          <dt>任务标识</dt>
          <dd>
            <code>{row.task || '—'}</code>
          </dd>
          <dt>状态</dt>
          <dd>{row.status ? '启用' : '停用'}</dd>
          <dt>备注</dt>
          <dd>{row.remark || '—'}</dd>
        </dl>
      </section>
      <section>
        <h3 className="mb-1 font-semibold">调度配置</h3>
        <dl className="detail-list">
          <dt>调度类型</dt>
          <dd>{scheduleType(row.type)}</dd>
          {row.type === 1 ? (
            <>
              <dt>Cron 表达式</dt>
              <dd>
                <code>{row.crontab}</code>
              </dd>
              <dt>周期说明</dt>
              <dd>{describeCron(row.crontab)}</dd>
            </>
          ) : (
            <>
              <dt>执行间隔</dt>
              <dd>{periodLabel(row)}</dd>
            </>
          )}
          <dt>仅执行一次</dt>
          <dd>{row.one_off ? '是' : '否'}</dd>
        </dl>
      </section>
      <section>
        <h3 className="mb-1 font-semibold">执行信息</h3>
        <dl className="detail-list">
          <dt>执行次数</dt>
          <dd>{row.total_run_count}</dd>
          <dt>上次执行</dt>
          <dd>{displayTime(row.last_run_time)}</dd>
          <dt>开始时间</dt>
          <dd>{displayTime(row.start_time)}</dd>
          {row.expire_seconds != null ? (
            <>
              <dt>过期时长</dt>
              <dd>{row.expire_seconds} 秒</dd>
            </>
          ) : (
            <>
              <dt>截止时间</dt>
              <dd>
                {row.expire_time ? displayTime(row.expire_time) : '不过期'}
              </dd>
            </>
          )}
        </dl>
      </section>
      <section>
        <h3 className="mb-1 font-semibold">任务参数与队列</h3>
        <dl className="detail-list">
          <dt>队列</dt>
          <dd>{row.queue || '—'}</dd>
          <dt>交换机</dt>
          <dd>{row.exchange || '—'}</dd>
          <dt>路由键</dt>
          <dd>{row.routing_key || '—'}</dd>
        </dl>
        {(
          [
            ['位置参数', row.args],
            ['关键字参数', row.kwargs],
          ] as const
        ).map(([label, value]) => (
          <div key={label} className="mt-3">
            <h4 className="mb-2 text-muted-foreground">{label}</h4>
            {value == null ? (
              '—'
            ) : (
              <pre className="max-h-64 overflow-auto rounded-md bg-muted p-3 text-xs">
                {stringify(value, null, 2)}
              </pre>
            )}
          </div>
        ))}
      </section>
    </div>
  )
}
