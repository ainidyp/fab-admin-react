import type { Log } from '@/api/logs/operation'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { displayTime } from '@/utils/date-time'
import { formatElapsed } from '@/utils/duration'
export function Details({ log }: { log: Log }) {
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button type="button" variant="ghost" size="sm">
          详情
        </Button>
      </DialogTrigger>
      <DialogContent aria-describedby={undefined} className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{`操作日志 · ${log.username || '—'}`}</DialogTitle>
        </DialogHeader>

        <div className="dialog-body">
          <dl className="detail-list">
            <dt>操作时间</dt>
            <dd>{displayTime(log.opera_time)}</dd>
            <dt>IP 地址</dt>
            <dd>{log.ip || '—'}</dd>
            <dt>位置</dt>
            <dd>
              {[log.country, log.region, log.city].filter(Boolean).join(' ') ||
                '—'}
            </dd>
            <dt>设备</dt>
            <dd>
              {[log.os, log.browser, log.device].filter(Boolean).join(' · ') ||
                '—'}
            </dd>
            <dt>结果</dt>
            <dd>{log.status === 1 ? '成功' : '失败'}</dd>
            {log.msg && (
              <>
                <dt>说明</dt>
                <dd>{log.msg}</dd>
              </>
            )}
            <dt>操作</dt>
            <dd>{log.title || '—'}</dd>
            <dt>请求</dt>
            <dd>{`${log.method} ${log.path}`}</dd>
            <dt>响应码</dt>
            <dd>{log.code ?? '—'}</dd>
            <dt>耗时</dt>
            <dd>{formatElapsed(log.cost_time)}</dd>
            <dt>追踪 ID</dt>
            <dd>{log.trace_id || '—'}</dd>
            <dt>参数</dt>
            <dd>
              {log.args && typeof log.args === 'object' ? (
                <pre className="max-h-72 overflow-auto rounded-md bg-muted p-3 text-xs">
                  {JSON.stringify(log.args, null, 2)}
                </pre>
              ) : (
                String(log.args ?? '') || '—'
              )}
            </dd>
          </dl>
        </div>
      </DialogContent>
    </Dialog>
  )
}
