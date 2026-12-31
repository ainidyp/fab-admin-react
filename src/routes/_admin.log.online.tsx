import { createFileRoute } from '@tanstack/react-router'
import { onlineSearch } from '@/api/logs/online'
import { Online } from '@/features/logs/online/page.online'
export const Route = createFileRoute('/_admin/log/online')({
  validateSearch: onlineSearch,
  component: Online,
})
