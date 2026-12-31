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
import type { Log } from '@/api/logs/login'
import { actionColumn, pagedOptions } from '@/components/data-table/options'
import { Badge } from '@/components/ui/badge'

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

const col = createColumnHelper<typeof features, Log>()
export const columns = col.columns([
  col.accessor('username', {
    enableSorting: true,
    header: '用户名',
    size: 98,
    enableHiding: false,
  }),
  col.accessor('browser', {
    enableSorting: true,
    header: '浏览器',
    size: 162,
    cell: ({ getValue }) => (
      <span className="block max-w-28 truncate @[56rem]/table:max-w-none">
        {getValue() ?? '—'}
      </span>
    ),

    enableColumnFilter: true,
    filterFn: 'equalsString',
  }),
  col.accessor('os', {
    enableSorting: true,
    header: '操作系统',
    size: 140,
    enableColumnFilter: true,
    filterFn: 'equalsString',
  }),
  col.accessor('ip', { enableSorting: true, header: 'IP 地址', size: 128 }),
  col.accessor('status', {
    enableSorting: true,
    header: '状态',
    size: 86,
    cell: (ctx) => (
      <Badge
        variant="outline"
        className={ctx.getValue() === 1 ? 'status-positive' : 'status-negative'}
      >
        {ctx.getValue() === 1 ? '成功' : '失败'}
      </Badge>
    ),
  }),
  col.accessor('login_time', {
    header: '登录时间',
    cell: ({ getValue }) => (
      <time className="table-time">{getValue() ?? '—'}</time>
    ),
    size: 188,
    enableSorting: true,
    sortDescFirst: true,
  }),
  col.display(actionColumn),
])
