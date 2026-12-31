import { createFileRoute } from '@tanstack/react-router'
import { noticeSearch } from '@/api/plugins/notice'
import { Notices } from '@/features/plugins/notice/page.notice'
export const Route = createFileRoute('/_admin/plugins/notice')({
  validateSearch: noticeSearch,
  component: Notices,
})
