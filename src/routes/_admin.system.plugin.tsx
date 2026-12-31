import { createFileRoute } from '@tanstack/react-router'
import { Plugins } from '@/features/system/plugin/page.plugin'
export const Route = createFileRoute('/_admin/system/plugin')({
  component: Plugins,
})
