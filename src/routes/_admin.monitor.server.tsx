import { createFileRoute } from '@tanstack/react-router'
import { Server } from '@/features/monitor/server/page.server'
export const Route = createFileRoute('/_admin/monitor/server')({
  component: Server,
})
