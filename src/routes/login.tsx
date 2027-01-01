import { createFileRoute, Navigate } from '@tanstack/react-router'
import { PagePending } from '@/components/layout/page-pending'
import { SessionStatus } from '@/components/layout/session-status'
import { ThemeSwitch } from '@/components/layout/theme-switch'
import { appTitle } from '@/config/config.env'
import { LoginForm } from '@/features/login/login-form'
import { useSession } from '@/hooks/use-session'
import { findPage, landingTarget, type Page } from '@/navigation/menu'

export const Route = createFileRoute('/login')({
  validateSearch: (query): { redirect?: Page['path']; frame?: string } => ({
    redirect: findPage(query.redirect)?.path,
    frame:
      (typeof query.frame === 'string' || typeof query.frame === 'number') &&
      /^\d+$/.test(String(query.frame))
        ? String(query.frame)
        : undefined,
  }),
  beforeLoad: ({ location }) => ({ returnSearch: location.state.returnSearch }),
  component: function LoginPage() {
    const { redirect, frame } = Route.useSearch()
    const { returnSearch } = Route.useRouteContext()
    const session = useSession()
    if (session.isPending || session.error)
      return <SessionStatus session={session} />
    if (session.data) {
      return (
        <PagePending>
          {redirect ? (
            <Navigate replace to={redirect} search={returnSearch} />
          ) : frame ? (
            <Navigate replace to="/embed/$id" params={{ id: frame }} />
          ) : (
            <Navigate replace {...landingTarget(session.data.nav)} />
          )}
        </PagePending>
      )
    }
    return (
      <main className="relative grid min-h-svh place-items-center px-4 py-16">
        <title>{`登录 · ${appTitle}`}</title>
        <div className="absolute top-4 right-4">
          <ThemeSwitch />
        </div>
        <div className="flex w-full max-w-sm flex-col items-center gap-4">
          <div className="flex items-center gap-2 text-lg font-semibold tracking-tight">
            <img src="/favicon.svg" className="size-7" alt="" />
            {appTitle}
          </div>
          <LoginForm />
        </div>
      </main>
    )
  },
})
