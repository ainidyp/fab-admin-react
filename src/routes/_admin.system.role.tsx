import { createFileRoute } from '@tanstack/react-router'
import { roleSearch } from '@/api/system/role'
import { Roles } from '@/features/system/role/page.role'
export const Route = createFileRoute('/_admin/system/role')({
  validateSearch: roleSearch,
  component: Roles,
})
