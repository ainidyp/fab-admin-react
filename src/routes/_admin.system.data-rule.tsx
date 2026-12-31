import { createFileRoute } from '@tanstack/react-router'
import { ruleSearch } from '@/api/system/data-rule'
import { Rules } from '@/features/system/data-permission/rule/page.rule'
export const Route = createFileRoute('/_admin/system/data-rule')({
  validateSearch: ruleSearch,
  component: Rules,
})
