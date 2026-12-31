import { Link } from '@tanstack/react-router'
import { ArrowUpRight } from 'lucide-react'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { useSession } from '@/hooks/use-session'
import { menuIcon } from '@/navigation/icons'

const shortcuts = [
  '/system/user',
  '/system/role',
  '/monitor/server',
  '/scheduler/manage',
]

export function Workspace() {
  const { data } = useSession()
  if (!data) return null
  const { user, nav } = data
  const profile = nav.byPath['/profile']
  const name = user.nickname || user.username
  const links = nav.visible.filter((page) => shortcuts.includes(page.path))
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex min-w-0 items-center gap-4">
          <Avatar className="size-14 text-xl font-semibold">
            {user.avatar && <AvatarImage src={user.avatar} alt="" />}
            <AvatarFallback>{name.slice(0, 1).toUpperCase()}</AvatarFallback>
          </Avatar>
          <div className="min-w-0">
            <h1 className="break-words page-title">你好，{name}</h1>
            <p className="mt-1 text-muted-foreground">
              {[user.dept, ...user.roles.filter((role) => role !== user.dept)]
                .filter(Boolean)
                .join(' · ') || user.username}
            </p>
          </div>
        </div>
        {profile && (
          <Button variant="outline" asChild>
            <Link to="/profile">{profile.title}</Link>
          </Button>
        )}
      </div>
      {links.length > 0 && (
        <section>
          <h2 className="mb-3 text-base font-semibold">快捷入口</h2>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {links.map((page) => {
              const Icon = menuIcon(page.icon)
              return (
                <Link
                  className="rounded-xl focus-visible:ring-2 focus-visible:ring-ring"
                  key={page.path}
                  to={page.path}
                >
                  <Card className="py-4 transition-colors hover:bg-muted/60">
                    <CardContent className="flex items-center gap-3 px-4 font-medium">
                      <Icon
                        aria-hidden
                        className="size-5 shrink-0 text-muted-foreground"
                      />
                      <span className="truncate">{page.title}</span>
                      <ArrowUpRight className="ml-auto size-4 shrink-0 text-muted-foreground" />
                    </CardContent>
                  </Card>
                </Link>
              )
            })}
          </div>
        </section>
      )}
    </div>
  )
}
