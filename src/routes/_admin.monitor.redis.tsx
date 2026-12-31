import { createFileRoute } from '@tanstack/react-router'
import { Redis } from '@/features/monitor/redis/page.redis'
export const Route = createFileRoute('/_admin/monitor/redis')({
  component: Redis,
})
