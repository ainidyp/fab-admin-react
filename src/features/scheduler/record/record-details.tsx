import type { RecordRow } from '@/api/scheduler/record'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { labels } from './table.record'
export function RecordDetails({ row }: { row: RecordRow }) {
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button type="button" variant="ghost" size="sm">
          详情
        </Button>
      </DialogTrigger>
      <DialogContent aria-describedby={undefined} className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>执行详情</DialogTitle>
        </DialogHeader>

        <div className="dialog-body">
          <dl className="detail-list">
            <dt>任务</dt>
            <dd>{row.name || '—'}</dd>
            <dt>任务 ID</dt>
            <dd>{row.task_id || '—'}</dd>
            <dt>状态</dt>
            <dd>{labels[row.status] ?? row.status}</dd>
            <dt>队列</dt>
            <dd>{row.queue || '—'}</dd>
            <dt>执行节点</dt>
            <dd>{row.worker || '—'}</dd>
            <dt>重试次数</dt>
            <dd>{row.retries ?? '—'}</dd>
            <dt>完成时间</dt>
            <dd>{row.date_done || '—'}</dd>
            <dt>位置参数</dt>
            <dd>{JSON.stringify(row.args) || '—'}</dd>
            <dt>关键字参数</dt>
            <dd>{JSON.stringify(row.kwargs) || '—'}</dd>
            <dt>结果</dt>
            <dd>
              {row.result == null ? (
                '—'
              ) : (
                <pre className="max-h-72 overflow-auto rounded-md bg-muted p-3 text-xs">
                  {JSON.stringify(row.result, null, 2)}
                </pre>
              )}
            </dd>
            <dt>异常</dt>
            <dd>{row.traceback || '—'}</dd>
          </dl>
        </div>
      </DialogContent>
    </Dialog>
  )
}
