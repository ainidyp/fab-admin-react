import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { getRouteApi, Navigate } from '@tanstack/react-router'
import { functionalUpdate, useTable } from '@tanstack/react-table'
import { RefreshCw, Search, Trash2 } from 'lucide-react'
import { useLayoutEffect } from 'react'
import { toast } from 'sonner'
import {
  listRecords,
  recordsKey,
  removeRecords,
  revokeTask,
} from '@/api/scheduler/record'
import { DataTableColumnHeader } from '@/components/data-table/column-header'
import { pagedOptions } from '@/components/data-table/options'
import { DataTablePagination } from '@/components/data-table/pagination'
import { DataTableViewOptions } from '@/components/data-table/view-options'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Empty } from '@/components/ui/empty'
import { Input } from '@/components/ui/input'
import { NativeSelect } from '@/components/ui/native-select'
import { Spinner } from '@/components/ui/spinner'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { usePermissions } from '@/hooks/use-session'
import { responseErrorMessage } from '@/lib/http/schema'
import { textValue } from '@/utils/search'
import { RecordDetails } from './record-details'
import { columns, features, labels } from './table.record'

const route = getRouteApi('/_admin/scheduler/record')
export function Records() {
  const search = route.useSearch()
  const navigate = route.useNavigate()
  const { page = 1, size = 20, name, task_id } = search
  const params = { page, size, name, task_id }
  const query = useQuery({
    queryKey: [...recordsKey, 'list', params],
    queryFn: ({ signal }) => listRecords(params, signal),
  })
  const { can } = usePermissions()
  const selectable = can('sys:task:del')
  const pagination = { pageIndex: page - 1, pageSize: size }
  const table = useTable({
    ...pagedOptions,
    features,
    columns,
    data: query.data?.items ?? [],
    pageCount: query.data?.total_pages,
    rowCount: query.data?.total ?? 0,
    state: { pagination },
    onPaginationChange: (updater) => {
      const { pageIndex, pageSize } = functionalUpdate(updater, pagination)
      void navigate({
        search: { ...params, page: pageIndex + 1, size: pageSize },
      })
    },
    getRowId: (row) => String(row.id),
    enableRowSelection: selectable,
    initialState: {
      ...pagedOptions.initialState,
      columnVisibility: { worker: false },
    },
    defaultColumn: {
      ...pagedOptions.defaultColumn,
      maxSize: 480,
      enableColumnFilter: false,
    },
  })
  const { resetColumnFilters, resetRowSelection, resetSorting } = table
  // biome-ignore lint/correctness/useExhaustiveDependencies: 地址变化（包括浏览器前进和后退）时清除本页操作，保留列设置。
  useLayoutEffect(() => {
    resetColumnFilters()
    resetRowSelection()
    resetSorting()
  }, [search, resetColumnFilters, resetRowSelection, resetSorting])
  const hasItems = Boolean(query.data?.items.length)
  const rows = table.getRowModel().rows
  const headers = table.getFlatHeaders()
  const selected = table
    .getFilteredSelectedRowModel()
    .rows.map((row) => row.original.id)
  const status = table.getColumn('status'),
    queue = table.getColumn('queue')
  const client = useQueryClient()
  const remove = useMutation({
    mutationFn: removeRecords,
    onSuccess: () => {
      resetRowSelection()
      void client.invalidateQueries({ queryKey: recordsKey })
      toast.success('执行记录已删除')
    },
    meta: { notifyError: true },
  })
  const revoke = useMutation({
    mutationFn: revokeTask,
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: recordsKey })
      toast.success('撤销请求已提交')
    },
    meta: { notifyError: true },
  })
  const canRevoke = can('sys:task:revoke')
  const lastPage = table.getPageCount() || 1
  if (query.data && page > lastPage)
    return (
      <Navigate
        replace
        to="/scheduler/record"
        search={{ ...params, page: lastPage }}
      />
    )
  const busy = remove.isPending || revoke.isPending
  return (
    <>
      <header className="mb-5 flex flex-wrap items-center justify-between gap-2">
        <h1 className="page-title">执行记录</h1>
        <div className="flex items-center justify-end gap-1">
          {selectable && selected.length > 0 && (
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button
                  type="button"
                  size="sm"
                  variant="destructive-ghost"
                  disabled={busy}
                >
                  删除所选
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>删除所选</AlertDialogTitle>
                  <AlertDialogDescription>{`确定要删除本页 ${selected.length} 条执行记录吗？`}</AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>取消</AlertDialogCancel>
                  <AlertDialogAction
                    variant="destructive"
                    onClick={() => remove.mutate(selected)}
                  >
                    删除所选
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          )}
          <Button
            type="button"
            variant="outline"
            disabled={query.isFetching}
            onClick={() => void query.refetch()}
          >
            <RefreshCw className={query.isFetching ? 'animate-spin' : ''} />
            刷新
          </Button>
        </div>
      </header>
      <div className="mb-4 grid gap-2 @[44rem]:grid-cols-[minmax(0,1fr)_auto] @4xl:gap-4">
        <form
          key={JSON.stringify(search)}
          className="grid min-w-0 grid-cols-2 items-center gap-2 @sm:flex"
          onReset={() => {
            resetColumnFilters()
            resetRowSelection()
            table.resetSorting()
            void navigate({ search: {} })
          }}
          onSubmit={(e) => {
            e.preventDefault()
            const data = new FormData(e.currentTarget)
            void navigate({
              search: {
                size,
                name: textValue(data, 'name'),
                task_id: textValue(data, 'task_id'),
              },
            })
          }}
        >
          <Input
            className="flex-1 @[44rem]:max-w-44"
            type="search"
            name="name"
            placeholder="任务名称"
            aria-label="任务名称"
            defaultValue={name ?? ''}
          />

          <Input
            className="flex-1 @[44rem]:max-w-56"
            type="search"
            name="task_id"
            placeholder="任务 ID"
            aria-label="任务 ID"
            defaultValue={task_id ?? ''}
          />

          <div className="col-span-2 flex items-center gap-1">
            <Button type="submit" variant="outline">
              <Search />
              查询
            </Button>
            <Button type="reset" variant="ghost">
              重置
            </Button>
          </div>
        </form>
        <div className="flex min-w-0 items-center gap-2">
          <div className="flex-1 *:w-full @[44rem]:w-28 @[44rem]:flex-none @4xl:w-32">
            <NativeSelect
              aria-label="本页状态"
              disabled={!hasItems}
              value={String(status?.getFilterValue() ?? '')}
              onChange={(event) => {
                resetRowSelection()
                status?.setFilterValue(event.target.value || undefined)
              }}
            >
              <option value="">本页状态</option>
              {Array.from(status?.getFacetedUniqueValues().keys() ?? []).map(
                (value) =>
                  typeof value === 'string' &&
                  value !== '' && (
                    <option key={value} value={value}>
                      {labels[value] ?? value}
                    </option>
                  ),
              )}
            </NativeSelect>
          </div>
          <div className="flex-1 *:w-full @[44rem]:w-32 @[44rem]:flex-none @4xl:w-44">
            <NativeSelect
              aria-label="本页队列"
              disabled={!hasItems}
              title={String(queue?.getFilterValue() || '本页队列')}
              value={String(queue?.getFilterValue() ?? '')}
              onChange={(event) => {
                resetRowSelection()
                queue?.setFilterValue(event.target.value || undefined)
              }}
            >
              <option value="">本页队列</option>
              {Array.from(queue?.getFacetedUniqueValues().keys() ?? []).map(
                (value) =>
                  typeof value === 'string' &&
                  value !== '' && (
                    <option key={value} value={value}>
                      {value}
                    </option>
                  ),
              )}
            </NativeSelect>
          </div>
          <DataTableViewOptions table={table} />
        </div>
      </div>
      {query.isPending ? (
        <Empty>
          <Spinner />
        </Empty>
      ) : query.error ? (
        <Empty role="alert">
          {responseErrorMessage(query.error)}
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => void query.refetch()}
          >
            重试
          </Button>
        </Empty>
      ) : !hasItems ? (
        <Empty>暂无数据</Empty>
      ) : (
        <div className="@container/table overflow-hidden rounded-md border">
          <Table className="management-table">
            <TableHeader>
              <TableRow>
                {selectable && (
                  <TableHead className="w-10 px-3 text-center @[1040px]:px-3">
                    <Checkbox
                      aria-label="全选本页"
                      checked={
                        table.getIsAllPageRowsSelected() ||
                        (table.getIsSomePageRowsSelected()
                          ? 'indeterminate'
                          : false)
                      }
                      disabled={!rows.length}
                      onCheckedChange={(checked) =>
                        table.toggleAllPageRowsSelected(checked === true)
                      }
                    />
                  </TableHead>
                )}
                {headers.map((header) => (
                  <DataTableColumnHeader key={header.id} header={header} />
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((row) => {
                return (
                  <TableRow
                    key={row.id}
                    data-state={row.getIsSelected() ? 'selected' : undefined}
                  >
                    {selectable && (
                      <TableCell className="w-10 px-3 text-center @[1040px]:px-3">
                        <Checkbox
                          aria-label={`选择记录 ${row.id}`}
                          checked={row.getIsSelected()}
                          disabled={!row.getCanSelect()}
                          onCheckedChange={(v) =>
                            row.toggleSelected(v === true)
                          }
                        />
                      </TableCell>
                    )}
                    {row.getVisibleCells().map((cell) =>
                      cell.column.getIsPinned() === 'end' ? (
                        <TableCell key={cell.id} className="sticky-end">
                          <div className="table-actions">
                            <RecordDetails row={row.original} />
                            {canRevoke && (
                              <AlertDialog>
                                <AlertDialogTrigger asChild>
                                  <Button
                                    type="button"
                                    variant="ghost"
                                    size="sm"
                                    disabled={busy}
                                  >
                                    撤销
                                  </Button>
                                </AlertDialogTrigger>
                                <AlertDialogContent>
                                  <AlertDialogHeader>
                                    <AlertDialogTitle>
                                      撤销任务
                                    </AlertDialogTitle>
                                    <AlertDialogDescription>{`确定要请求撤销任务 ${row.original.task_id} 吗？`}</AlertDialogDescription>
                                  </AlertDialogHeader>
                                  <AlertDialogFooter>
                                    <AlertDialogCancel>取消</AlertDialogCancel>
                                    <AlertDialogAction
                                      variant="destructive"
                                      disabled={busy}
                                      onClick={() =>
                                        revoke.mutate(row.original.task_id)
                                      }
                                    >
                                      撤销
                                    </AlertDialogAction>
                                  </AlertDialogFooter>
                                </AlertDialogContent>
                              </AlertDialog>
                            )}
                            {selectable && (
                              <AlertDialog>
                                <AlertDialogTrigger asChild>
                                  <Button
                                    type="button"
                                    variant="destructive-ghost"
                                    size="icon-sm"
                                    aria-label="删除"
                                    title="删除"
                                    disabled={busy}
                                  >
                                    <Trash2 />
                                  </Button>
                                </AlertDialogTrigger>
                                <AlertDialogContent>
                                  <AlertDialogHeader>
                                    <AlertDialogTitle>
                                      删除执行记录
                                    </AlertDialogTitle>
                                    <AlertDialogDescription>{`确定要删除任务 ${row.original.task_id} 的记录吗？`}</AlertDialogDescription>
                                  </AlertDialogHeader>
                                  <AlertDialogFooter>
                                    <AlertDialogCancel>取消</AlertDialogCancel>
                                    <AlertDialogAction
                                      variant="destructive"
                                      disabled={busy}
                                      onClick={() =>
                                        remove.mutate([row.original.id])
                                      }
                                    >
                                      删除
                                    </AlertDialogAction>
                                  </AlertDialogFooter>
                                </AlertDialogContent>
                              </AlertDialog>
                            )}
                          </div>
                        </TableCell>
                      ) : (
                        <TableCell
                          key={cell.id}
                          style={{ maxWidth: cell.column.getSize() }}
                          title={
                            typeof cell.getValue() === 'string'
                              ? String(cell.getValue())
                              : undefined
                          }
                        >
                          <table.FlexRender cell={cell} />
                        </TableCell>
                      ),
                    )}
                  </TableRow>
                )
              })}
              {!rows.length && (
                <TableRow>
                  <TableCell
                    className="text-center text-muted-foreground"
                    colSpan={headers.length + (selectable ? 1 : 0)}
                  >
                    本页无匹配项
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
      )}
      <DataTablePagination table={table} />
    </>
  )
}
