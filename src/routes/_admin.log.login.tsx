import { createFileRoute } from '@tanstack/react-router'
import { loginSearch } from '@/api/logs/login'
import { LoginLogs } from '@/features/logs/login/page.login'
export const Route = createFileRoute('/_admin/log/login')({
  validateSearch: loginSearch,
  component: LoginLogs,
})
