import { createFileRoute } from '@tanstack/react-router'
import { Workspace } from '@/features/dashboard/workspace/workspace'

export const Route = createFileRoute('/_admin/workspace')({
  component: Workspace,
})
