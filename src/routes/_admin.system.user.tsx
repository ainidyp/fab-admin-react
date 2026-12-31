import { createFileRoute } from '@tanstack/react-router'
import { userSearch } from '@/api/system/user'
import { Users } from '@/features/system/user/page.user'
export const Route = createFileRoute('/_admin/system/user')({
  validateSearch: userSearch,
  component: Users,
})
