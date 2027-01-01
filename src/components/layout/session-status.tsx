import { Button } from '@/components/ui/button'
import { appTitle } from '@/config/config.env'
import type { SessionState } from '@/hooks/use-session'
import { ApiError } from '@/lib/http/client'
import { PagePending } from './page-pending'
import { SignOut } from './sign-out'

export function SessionStatus({ session }: { session: SessionState }) {
  if (
    session.fetchStatus !== 'paused' &&
    (!session.error || session.fetchStatus === 'fetching')
  )
    return <PagePending label="正在加载账户" />
  return (
    <main className="grid min-h-svh place-content-center justify-items-center gap-5 p-6 text-center">
      <title>{appTitle}</title>
      {session.fetchStatus === 'paused' ? (
        <p role="status">网络已断开，恢复连接后将自动重试</p>
      ) : (
        session.error && (
          <>
            <h1 className="text-xl font-semibold">
              {session.error instanceof ApiError && session.error.status === 403
                ? '没有访问权限'
                : '账户信息加载失败'}
            </h1>
            <div className="flex gap-3">
              <Button type="button" onClick={session.refetch}>
                重试
              </Button>
              <SignOut />
            </div>
          </>
        )
      )}
    </main>
  )
}
