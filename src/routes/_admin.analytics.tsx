import { createFileRoute } from '@tanstack/react-router'
import { Analytics } from '@/features/dashboard/analytics/analytics'
export const Route = createFileRoute('/_admin/analytics')({
  component: Analytics,
})
