import { createFileRoute, Navigate } from '@tanstack/react-router'
import { PagePending } from '@/components/layout/page-pending'
import { SessionStatus } from '@/components/layout/session-status'
import { useSession } from '@/hooks/use-session'
import { landingTarget } from '@/navigation/menu'

export const Route = createFileRoute('/')({
  component: function Index() {
    const session = useSession()
    if (session.isPending || session.error)
      return <SessionStatus session={session} />

    return (
      <PagePending>
        {session.data ? (
          <Navigate replace {...landingTarget(session.data.nav)} />
        ) : (
          <Navigate replace to="/login" />
        )}
      </PagePending>
    )
  },
})
