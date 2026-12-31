import { createFileRoute } from '@tanstack/react-router'
import { configSearch } from '@/api/plugins/config'
import { Configs } from '@/features/plugins/config/page.config'
export const Route = createFileRoute('/_admin/plugins/config')({
  validateSearch: configSearch,
  component: Configs,
})
