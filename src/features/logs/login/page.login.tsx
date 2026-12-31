import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { getRouteApi, Navigate } from '@tanstack/react-router'
import { functionalUpdate, useTable } from '@tanstack/react-table'
import { Search, Trash2 } from 'lucide-react'
import { useLayoutEffect } from 'react'
import { toast } from 'sonner'
import { clearLogs, getLogs, loginLogsKey, removeLogs } from '@/api/logs/login'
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
import { Details } from './details.login'
import { columns, features } from './table.login'

const route = getRouteApi('/_admin/log/login')
export function LoginLogs() {
  const search = route.useSearch()
  const navigate = route.useNavigate()
  const { page = 1, size = 20, username, ip, status } = search
  const params = { page, size, username, ip, status }
  const query = useQuery({
    queryKey: [...loginLogsKey, 'list', params],
    queryFn: ({ signal }) => getLogs(params, signal),
  })
  const { can } = usePermissions()
  const selectable = can('log:login:del')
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
  const browser = table.getColumn('browser'),
    os = table.getColumn('os')
  const client = useQueryClient()
  const remove = useMutation({
    mutationFn: removeLogs,
    onSuccess: () => {
      resetRowSelection()
      void client.invalidateQueries({ queryKey: loginLogsKey })
      toast.success('记录已删除')
    },
    meta: { notifyError: true },
  })
  const clear = useMutation({
    mutationFn: clearLogs,
    onSuccess: () => {
      resetRowSelection()
      void client.invalidateQueries({ queryKey: loginLogsKey })
      toast.success('登录日志已清空')
    },
    meta: { notifyError: true },
  })
  const busy = remove.isPending || clear.isPending
  const lastPage = table.getPageCount() || 1
  if (query.data && page > lastPage)
    return (
      <Navigate
        to="/log/login"
        search={{ ...params, page: lastPage }}
        replace
      />
    )

  return (
    <>
      <header className="mb-5 flex flex-wrap items-center justify-between gap-2">
        <h1 className="page-title">登录日志</h1>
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
                  <AlertDialogDescription>{`确定要删除本页 ${selected.length} 条登录日志吗？`}</AlertDialogDescription>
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
          {can('log:login:clear') && (
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button
                  type="button"
                  size="sm"
                  variant="destructive-ghost"
                  disabled={busy}
                >
                  清空
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>清空登录日志</AlertDialogTitle>
                  <AlertDialogDescription>
                    全部登录日志都将删除，包含当前筛选范围外的记录。
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>取消</AlertDialogCancel>
                  <AlertDialogAction
                    variant="destructive"
                    onClick={() => clear.mutate()}
                  >
                    清空
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          )}
        </div>
      </header>
      <div className="mb-4 grid gap-2 @[44rem]:grid-cols-[minmax(0,1fr)_auto] @4xl:gap-4">
        <form
          key={JSON.stringify(search)}
          className="grid min-w-0 grid-cols-2 items-center gap-2 @md:flex"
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
                username: textValue(data, 'username'),
                ip: textValue(data, 'ip'),
                status: textValue(data, 'status'),
              },
            })
          }}
        >
          <Input
            className="flex-1 @[44rem]:max-w-40"
            name="username"
            type="search"
            aria-label="用户名"
            placeholder="用户名"
            defaultValue={username ?? ''}
          />

          <Input
            className="flex-1 @[44rem]:max-w-40"
            name="ip"
            type="search"
            aria-label="IP 地址"
            placeholder="IP 地址"
            defaultValue={ip ?? ''}
          />

          <div className="*:w-full @md:shrink-0">
            <NativeSelect
              name="status"
              aria-label="筛选状态"
              defaultValue={status ?? ''}
            >
              <option value="">全部状态</option>
              <option value="1">成功</option>
              <option value="0">失败</option>
            </NativeSelect>
          </div>
          <div className="flex items-center gap-1 justify-self-end">
            <Button type="submit" variant="outline" title="查询">
              <Search />
              <span className="@[44rem]:@max-3xl:sr-only">查询</span>
            </Button>
            <Button type="reset" variant="ghost">
              重置
            </Button>
          </div>
        </form>
        <div className="flex min-w-0 items-center gap-2">
          <div className="min-w-30 flex-1 *:w-full @[44rem]:w-32 @[44rem]:flex-none @4xl:w-44">
            <NativeSelect
              aria-label="本页浏览器"
              disabled={!hasItems}
              title={String(browser?.getFilterValue() || '本页浏览器')}
              value={String(browser?.getFilterValue() ?? '')}
              onChange={(event) => {
                resetRowSelection()
                browser?.setFilterValue(event.target.value || undefined)
              }}
            >
              <option value="">本页浏览器</option>
              {Array.from(browser?.getFacetedUniqueValues().keys() ?? []).map(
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
          <div className="flex-1 *:w-full @[44rem]:w-28 @[44rem]:flex-none @4xl:w-32">
            <NativeSelect
              aria-label="本页系统"
              disabled={!hasItems}
              title={String(os?.getFilterValue() || '本页系统')}
              value={String(os?.getFilterValue() ?? '')}
              onChange={(event) => {
                resetRowSelection()
                os?.setFilterValue(event.target.value || undefined)
              }}
            >
              <option value="">本页系统</option>
              {Array.from(os?.getFacetedUniqueValues().keys() ?? []).map(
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
          <Table className="management-table [&_td:has(time)]:min-w-24">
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
              {rows.map((row) => (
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
                        onCheckedChange={(v) => row.toggleSelected(v === true)}
                      />
                    </TableCell>
                  )}
                  {row.getVisibleCells().map((cell) =>
                    cell.column.getIsPinned() === 'end' ? (
                      <TableCell key={cell.id} className="sticky-end">
                        <div className="table-actions">
                          <Details log={row.original} />
                          {selectable && (
                            <AlertDialog>
                              <AlertDialogTrigger asChild>
                                <Button
                                  type="button"
                                  variant="destructive-ghost"
                                  size="icon-sm"
                                  disabled={busy}
                                  title="删除"
                                  aria-label="删除"
                                >
                                  <Trash2 />
                                </Button>
                              </AlertDialogTrigger>
                              <AlertDialogContent>
                                <AlertDialogHeader>
                                  <AlertDialogTitle>
                                    删除登录日志
                                  </AlertDialogTitle>
                                  <AlertDialogDescription>{`确定要删除 ${row.original.username ?? '—'} 在 ${row.original.login_time} 的记录吗？`}</AlertDialogDescription>
                                </AlertDialogHeader>
                                <AlertDialogFooter>
                                  <AlertDialogCancel>取消</AlertDialogCancel>
                                  <AlertDialogAction
                                    variant="destructive"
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
              ))}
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
