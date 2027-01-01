import {
  createFileRoute,
  Link,
  Navigate,
  Outlet,
  useMatches,
} from '@tanstack/react-router'
import { AdminLayout } from '@/components/layout/admin-layout'
import { PagePending } from '@/components/layout/page-pending'
import { SessionStatus } from '@/components/layout/session-status'
import { SignOut } from '@/components/layout/sign-out'
import { appTitle } from '@/config/config.env'
import { useSession } from '@/hooks/use-session'
import { sessionMarker } from '@/lib/auth/session'
import { findPage, target } from '@/navigation/menu'

export const Route = createFileRoute('/_admin')({
  beforeLoad: () => ({ entrySession: sessionMarker() }),
  component: function ProtectedArea() {
    const { entrySession } = Route.useRouteContext()
    const match = useMatches({ select: (matches) => matches.at(-1) })
    const path = match?.pathname
    const session = useSession()
    // 匿名访问可回跳；已打开的工作区不能把查询条件带到其他会话。
    if (entrySession && entrySession !== sessionMarker())
      return (
        <PagePending>
          <Navigate replace to="/login" />
        </PagePending>
      )
    if (session.error || session.isPending)
      return <SessionStatus session={session} />
    if (!session.data) {
      const requested = findPage(path)?.path
      const frame = path?.match(/^\/embed\/(\d+)$/)?.[1]
      return (
        <PagePending>
          <Navigate
            replace
            to="/login"
            state={{ returnSearch: requested ? match?.search : undefined }}
            search={{
              redirect: requested === '/workspace' ? undefined : requested,
              frame,
            }}
          />
        </PagePending>
      )
    }
    const { user, nav, sessionId } = session.data
    const current = path && nav.byPath[path]
    if (!current) {
      return (
        <main className="grid min-h-svh place-content-center justify-items-center gap-4 p-6">
          <title>{`没有访问权限 · ${appTitle}`}</title>
          <h1 className="text-xl font-semibold">没有访问权限</h1>
          {nav.landing && (
            <Link
              className="underline underline-offset-4"
              {...target(nav.landing)}
            >
              前往{nav.landing.title}
            </Link>
          )}
          <SignOut />
        </main>
      )
    }
    return (
      <AdminLayout
        key={sessionId ?? user.username}
        user={user}
        nav={nav}
        current={current}
      >
        <title>{`${current.title} · ${appTitle}`}</title>
        <Outlet />
      </AdminLayout>
    )
  },
})
