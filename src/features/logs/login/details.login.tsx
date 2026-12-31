import type { Log } from '@/api/logs/login'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { displayTime } from '@/utils/date-time'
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
          <DialogTitle>{`登录日志 · ${log.username || '—'}`}</DialogTitle>
        </DialogHeader>

        <div className="dialog-body">
          <dl className="detail-list">
            <dt>登录时间</dt>
            <dd>{displayTime(log.login_time)}</dd>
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
          </dl>
        </div>
      </DialogContent>
    </Dialog>
  )
}
