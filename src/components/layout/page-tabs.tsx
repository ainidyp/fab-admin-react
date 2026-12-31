import { Link, useMatches, useNavigate } from '@tanstack/react-router'
import { X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Button } from '@/components/ui/button'
import { ScrollArea, ScrollBar } from '@/components/ui/scroll-area'
import { type Destination, type Navigation, target } from '@/navigation/menu'

type Tab = { path: Destination['path']; search?: Record<string, unknown> }
export function PageTabs({
  current,
  nav,
}: {
  current: Destination
  nav: Navigation
}) {
  const navigate = useNavigate()
  const search = useMatches({ select: (matches) => matches.at(-1)?.search })
  const pinned = nav.landing?.path
  const [tabs, setTabs] = useState<Tab[]>(() =>
    pinned ? [{ path: pinned }] : [],
  )
  useEffect(() => {
    setTabs((prev) => {
      const next = prev.filter((t) => nav.byPath[t.path])
      if (pinned && next[0]?.path !== pinned) {
        const i = next.findIndex((t) => t.path === pinned)
        next.unshift(i < 0 ? { path: pinned } : next.splice(i, 1)[0])
      }
      const index = next.findIndex((t) => t.path === current.path)
      next[index < 0 ? next.length : index] = { path: current.path, search }
      return next
    })
  }, [current, search, nav.byPath, pinned])
  if (tabs.length < 2) return null
  return (
    <ScrollArea className="shrink-0 border-b">
      <nav aria-label="已打开页面" className="flex gap-2 px-4 sm:px-6">
        {tabs.map(({ path, search }, index) => {
          const page = nav.byPath[path]
          if (!page) return null
          const active = path === current.path
          return (
            <div
              key={path}
              ref={
                active
                  ? (node) => {
                      node?.scrollIntoView({
                        block: 'nearest',
                        inline: 'nearest',
                      })
                    }
                  : undefined
              }
              data-active={active}
              className="flex shrink-0 items-center gap-1 border-b-2 border-transparent text-muted-foreground hover:text-foreground data-[active=true]:border-primary data-[active=true]:text-foreground"
            >
              <Link
                {...target(page)}
                search={search}
                className="max-w-44 truncate px-2 py-2 font-medium"
              >
                {page.title}
              </Link>
              {path !== pinned && (
                <Button
                  size="icon-xs"
                  variant="ghost"
                  aria-label={`关闭${page.title}`}
                  onClick={() => {
                    setTabs((prev) => prev.filter((tab) => tab.path !== path))
                    const next = tabs[index - 1] ?? tabs[index + 1]
                    const to = next && nav.byPath[next.path]
                    if (active && to)
                      void navigate({
                        ...target(to),
                        search: next.search,
                        replace: true,
                      })
                  }}
                >
                  <X />
                </Button>
              )}
            </div>
          )
        })}
      </nav>
      <ScrollBar orientation="horizontal" />
    </ScrollArea>
  )
}
