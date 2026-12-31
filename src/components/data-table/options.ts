import {
  columnOrderingFeature,
  columnPinningFeature,
  columnResizingFeature,
  columnSizingFeature,
  columnVisibilityFeature,
  createSortedRowModel,
  rowPaginationFeature,
  rowSortingFeature,
  sortFn_basic,
  tableFeatures,
} from '@tanstack/react-table'

export const columnFeatures = tableFeatures({
  columnVisibilityFeature,
  columnSizingFeature,
  columnResizingFeature,
  columnOrderingFeature,
  columnPinningFeature,
})
export const sortedFeatures = tableFeatures({
  ...columnFeatures,
  rowSortingFeature,
  sortedRowModel: createSortedRowModel(),
  sortFns: { basic: sortFn_basic },
})
const pinnedActions = { start: [], end: ['actions'] }
export const pagedOptions = {
  features: tableFeatures({ ...sortedFeatures, rowPaginationFeature }),
  initialState: {
    columnPinning: pinnedActions,
  },
  manualPagination: true,
  renderFallbackValue: '—',
  columnResizeMode: 'onChange',
  enableMultiSort: false,
  autoResetSorting: true,
  defaultColumn: {
    minSize: 76,
    maxSize: 540,
    enableSorting: false,
    sortFn: 'basic',
  },
} as const

export const actionColumn = {
  id: 'actions',
  header: '操作',
  enableHiding: false,
  enableResizing: false,
  enableSorting: false,
  enableColumnFilter: false,
  size: 1,
  minSize: 1,
} as const
