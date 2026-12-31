import { createFileRoute } from '@tanstack/react-router'
import { ExternalLink } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useSession } from '@/hooks/use-session'

export const Route = createFileRoute('/_admin/embed/$id')({
  component: function EmbeddedPage() {
    const { id } = Route.useParams()
    const { data } = useSession()
    const page = data?.nav.byPath[`/embed/${id}`]
    if (page?.kind !== 'frame') return null
    return (
      <section className="flex h-full min-h-80 flex-col gap-4">
        <header className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="page-title">{page.title}</h1>
          <Button variant="outline" asChild>
            <a href={page.url} target="_blank" rel="noreferrer">
              在新窗口打开
              <ExternalLink className="size-4" />
            </a>
          </Button>
        </header>
        <iframe
          title={page.title}
          className="w-full flex-1 rounded-lg border"
          src={page.url}
          referrerPolicy="no-referrer"
          sandbox="allow-scripts allow-forms allow-popups"
        />
      </section>
    )
  },
})
