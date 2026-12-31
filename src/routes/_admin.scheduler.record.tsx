import { createFileRoute } from '@tanstack/react-router'
import { recordSearch } from '@/api/scheduler/record'
import { Records } from '@/features/scheduler/record/page.record'
export const Route = createFileRoute('/_admin/scheduler/record')({
  validateSearch: recordSearch,
  component: Records,
})
