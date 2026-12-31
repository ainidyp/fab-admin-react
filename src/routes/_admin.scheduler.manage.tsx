import { createFileRoute } from '@tanstack/react-router'
import { scheduleSearch } from '@/api/scheduler/manage'
import { Scheduler } from '@/features/scheduler/manage/page.manage'
export const Route = createFileRoute('/_admin/scheduler/manage')({
  validateSearch: scheduleSearch,
  component: Scheduler,
})
