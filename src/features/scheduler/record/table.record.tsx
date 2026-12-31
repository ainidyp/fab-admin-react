import {
  columnFacetingFeature,
  columnFilteringFeature,
  createColumnHelper,
  createFacetedRowModel,
  createFacetedUniqueValues,
  createFilteredRowModel,
  filterFn_equalsString,
  rowSelectionFeature,
  tableFeatures,
} from '@tanstack/react-table'
import type { RecordRow } from '@/api/scheduler/record'
import { actionColumn, pagedOptions } from '@/components/data-table/options'
import { TextCell } from '@/components/data-table/text-cell'
import { Badge } from '@/components/ui/badge'

// 分页和查询范围由后端决定。表格的行模型只处理当前已经取得的数据。
export const features = tableFeatures({
  ...pagedOptions.features,
  rowSelectionFeature,
  columnFilteringFeature,
  columnFacetingFeature,
  facetedRowModel: createFacetedRowModel(),
  facetedUniqueValues: createFacetedUniqueValues(),
  filteredRowModel: createFilteredRowModel(),
  filterFns: { equalsString: filterFn_equalsString },
})

export const labels: Record<string, string> = {
  STARTED: '执行中',
  RECEIVED: '已接收',
  SUCCESS: '成功',
  PENDING: '等待中',
  FAILURE: '失败',
  RETRY: '重试中',
  REVOKED: '已撤销',
}

const col = createColumnHelper<typeof features, RecordRow>()
export const columns = col.columns([
  col.accessor('name', {
    enableSorting: true,
    header: '任务名称',
    size: 144,
    enableHiding: false,
    cell: (ctx) => ctx.getValue()?.split('.').at(-1) || '—',
  }),
  col.accessor('status', {
    enableSorting: true,
    header: '状态',
    size: 94,
    enableColumnFilter: true,
    filterFn: 'equalsString',
    cell: (ctx) => {
      const status = ctx.getValue()
      return (
        <Badge
          variant="outline"
          className={
            status === 'SUCCESS'
              ? 'status-positive'
              : status === 'FAILURE'
                ? 'status-negative'
                : status === 'STARTED'
                  ? 'bg-info/10'
                  : 'text-muted-foreground'
          }
        >
          {labels[status] ?? status}
        </Badge>
      )
    },
  }),
  col.accessor('task_id', {
    cell: ({ getValue }) => <TextCell value={getValue()} />,
    header: '任务 ID',
    size: 146,
  }),
  col.accessor('queue', {
    enableSorting: true,
    header: '队列',
    size: 90,
    enableColumnFilter: true,
    filterFn: 'equalsString',
  }),
  col.accessor('worker', { header: '执行节点', size: 180 }),
  col.accessor('retries', {
    header: '重试',
    size: 78,
    enableSorting: true,
    sortDescFirst: true,
  }),
  col.accessor((r) => r.date_done ?? undefined, {
    header: '完成时间',
    cell: ({ getValue }) => (
      <time className="table-time">{getValue() ?? '—'}</time>
    ),
    id: 'date_done',
    size: 182,
    enableSorting: true,
    sortDescFirst: true,
    sortUndefined: 'last',
  }),
  col.display(actionColumn),
])
