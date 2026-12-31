import { createFileRoute } from '@tanstack/react-router'
import { operationSearch } from '@/api/logs/operation'
import { OperationLogs } from '@/features/logs/operation/page.operation'
export const Route = createFileRoute('/_admin/log/opera')({
  validateSearch: operationSearch,
  component: OperationLogs,
})
