import {
  columnFacetingFeature,
  columnFilteringFeature,
  createColumnHelper,
  createFacetedRowModel,
  createFacetedUniqueValues,
  createFilteredRowModel,
  filterFn_equalsString,
  filterFn_includesString,
  rowSelectionFeature,
  tableFeatures,
} from '@tanstack/react-table'
import type { Log } from '@/api/logs/operation'
import { actionColumn, pagedOptions } from '@/components/data-table/options'
import { TextCell } from '@/components/data-table/text-cell'
import { Badge } from '@/components/ui/badge'

export const features = tableFeatures({
  ...pagedOptions.features,
  rowSelectionFeature,
  columnFilteringFeature,
  columnFacetingFeature,
  facetedRowModel: createFacetedRowModel(),
  facetedUniqueValues: createFacetedUniqueValues(),
  filteredRowModel: createFilteredRowModel(),
  filterFns: {
    equalsString: filterFn_equalsString,
    includesString: filterFn_includesString,
  },
})

const col = createColumnHelper<typeof features, Log>()
export const columns = col.columns([
  col.accessor('username', {
    enableSorting: true,
    header: '用户名',
    size: 90,
    enableHiding: false,
  }),
  col.accessor('title', {
    header: '操作名称',
    enableSorting: true,
    size: 146,
    enableHiding: false,
  }),
  col.accessor('method', {
    enableSorting: true,
    header: '请求方式',
    size: 106,
    enableColumnFilter: true,
    filterFn: 'equalsString',
  }),
  col.accessor('path', {
    cell: ({ getValue }) => <TextCell value={getValue()} />,
    header: '请求路径',
    size: 225,
    enableColumnFilter: true,
    filterFn: 'includesString',
  }),
  col.accessor('ip', { enableSorting: true, header: 'IP 地址', size: 118 }),
  col.accessor('status', {
    enableSorting: true,
    header: '状态',
    size: 82,
    cell: (ctx) => (
      <Badge
        variant="outline"
        className={ctx.getValue() === 1 ? 'status-positive' : 'status-negative'}
      >
        {ctx.getValue() === 1 ? '成功' : '失败'}
      </Badge>
    ),
  }),
  col.accessor('cost_time', {
    id: 'cost',
    header: '耗时',
    size: 90,
    enableSorting: true,
    sortDescFirst: true,
    cell: (ctx) => {
      const ms = ctx.getValue()
      return (
        <span title={`${ms} ms`}>
          {ms >= 1000
            ? `${Number((ms / 1000).toFixed(2))} s`
            : `${Number(ms.toFixed(1))} ms`}
        </span>
      )
    },
  }),
  col.accessor('opera_time', {
    header: '操作时间',
    cell: ({ getValue }) => (
      <time className="table-time">{getValue() ?? '—'}</time>
    ),
    size: 186,
    enableSorting: true,
    sortDescFirst: true,
  }),
  col.display(actionColumn),
])
