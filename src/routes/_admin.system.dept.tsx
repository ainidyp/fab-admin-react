import { createFileRoute } from '@tanstack/react-router'
import { deptSearch } from '@/api/system/dept'
import { Departments } from '@/features/system/dept/page.dept'
export const Route = createFileRoute('/_admin/system/dept')({
  validateSearch: deptSearch,
  component: Departments,
})
