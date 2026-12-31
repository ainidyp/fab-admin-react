import { createFileRoute } from '@tanstack/react-router'
import { scopeSearch } from '@/api/system/data-scope'
import { Scopes } from '@/features/system/data-permission/scope/page.scope'
export const Route = createFileRoute('/_admin/system/data-scope')({
  validateSearch: scopeSearch,
  component: Scopes,
})
