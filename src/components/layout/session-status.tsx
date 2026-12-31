import { Button } from '@/components/ui/button'
import { Spinner } from '@/components/ui/spinner'
import { appTitle } from '@/config/config.env'
import type { SessionState } from '@/hooks/use-session'
import { ApiError } from '@/lib/http/client'
import { SignOut } from './sign-out'

export function SessionStatus({ session }: { session: SessionState }) {
  const { error, refetch } = session
  return (
    <main className="grid min-h-svh place-content-center justify-items-center gap-5 p-6 text-center">
      <title>{appTitle}</title>
      {session.fetchStatus === 'paused' ? (
        <p role="status">网络已断开，恢复连接后将自动重试</p>
      ) : session.fetchStatus === 'fetching' || !error ? (
        <Spinner aria-label="正在加载账户" />
      ) : (
        <>
          <h1 className="text-xl font-semibold">
            {error instanceof ApiError && error.status === 403
              ? '没有访问权限'
              : '账户信息加载失败'}
          </h1>
          <div className="flex gap-3">
            <Button type="button" onClick={() => void refetch()}>
              重试
            </Button>
            <SignOut />
          </div>
        </>
      )}
    </main>
  )
}
