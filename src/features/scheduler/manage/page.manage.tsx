import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { getRouteApi, Navigate } from '@tanstack/react-router'
import {
  createColumnHelper,
  functionalUpdate,
  useTable,
} from '@tanstack/react-table'
import { Search, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import {
  deleteSchedule,
  listSchedules,
  runSchedule,
  type Schedule,
  scheduleListKey,
  schedulesKey,
  setScheduleStatus,
} from '@/api/scheduler/manage'
import { recordsKey } from '@/api/scheduler/record'
import { DataTableColumnHeader } from '@/components/data-table/column-header'
import { actionColumn, pagedOptions } from '@/components/data-table/options'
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
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Empty } from '@/components/ui/empty'
import { Input } from '@/components/ui/input'
import { NativeSelect } from '@/components/ui/native-select'
import { Spinner } from '@/components/ui/spinner'
import {
  Table,
  TableBody,
  TableCell,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { usePermissions } from '@/hooks/use-session'
import { responseErrorMessage } from '@/lib/http/schema'
import { textValue } from '@/utils/search'
import { periodLabel } from './display.manage'
import { ScheduleEditor } from './form.manage'

const features = pagedOptions.features
const col = createColumnHelper<typeof features, Schedule>()
const columns = col.columns([
  col.accessor('name', {
    header: '任务名称',
    size: 208,
    enableHiding: false,
    enableSorting: true,
    cell: ({ row, getValue }) => (
      <span title={row.original.task ?? undefined}>{getValue()}</span>
    ),
  }),
  col.accessor(periodLabel, {
    header: '调度周期',
    size: 151,
    id: 'period',
    cell: ({ row, getValue }) => (
      <span
        title={
          row.original.type === 1
            ? (row.original.crontab ?? undefined)
            : undefined
        }
      >
        {getValue()}
      </span>
    ),
  }),
  col.accessor('status', {
    header: '状态',
    size: 90,
    enableSorting: true,
    cell: ({ getValue }) => (
      <Badge
        variant="outline"
        className={getValue() ? 'status-positive' : 'text-muted-foreground'}
      >
        {getValue() ? '启用' : '停用'}
      </Badge>
    ),
  }),
  col.accessor('total_run_count', {
    header: '执行次数',
    size: 108,
    enableSorting: true,
  }),
  col.accessor('last_run_time', {
    header: '上次执行',
    cell: ({ getValue }) => (
      <time className="table-time">{getValue() ?? '—'}</time>
    ),
    size: 177,
    enableSorting: true,
  }),
])
const withActions = [...columns, col.display(actionColumn)]

const route = getRouteApi('/_admin/scheduler/manage')
export function Scheduler() {
  const search = route.useSearch()
  const navigate = route.useNavigate()
  const { page = 1, size = 20, name, type } = search
  const params = { page, size, name, type }
  const query = useQuery({
    queryKey: [...scheduleListKey, params],
    queryFn: ({ signal }) => listSchedules(params, signal),
  })
  const pagination = { pageIndex: page - 1, pageSize: size }
  const { can } = usePermissions()
  const run = can('sys:task:exec'),
    edit = can('sys:task:edit'),
    del = can('sys:task:del')
  const hasActions = run || edit || del
  const table = useTable({
    ...pagedOptions,
    features,
    columns: hasActions ? withActions : columns,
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
  })
  const client = useQueryClient()
  const execute = useMutation({
    mutationFn: runSchedule,
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: recordsKey })
      toast.success('执行请求已提交')
    },
    meta: { notifyError: true },
  })
  const toggle = useMutation({
    mutationFn: setScheduleStatus,
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: scheduleListKey })
      toast.success('任务状态已更新')
    },
    meta: { notifyError: true },
  })
  const remove = useMutation({
    mutationFn: deleteSchedule,
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: schedulesKey })
      toast.success('定时任务已删除')
    },
    meta: { notifyError: true },
  })
  const lastPage = table.getPageCount() || 1
  if (query.data && page > lastPage)
    return (
      <Navigate
        replace
        to="/scheduler/manage"
        search={{ ...params, page: lastPage }}
      />
    )
  const busy = execute.isPending || toggle.isPending || remove.isPending
  return (
    <>
      <header className="mb-5 flex flex-wrap items-center justify-between gap-2">
        <h1 className="page-title">定时任务</h1>
        {can('sys:task:add') && <ScheduleEditor />}
      </header>
      <div className="filter-bar">
        <form
          key={JSON.stringify(search)}
          onSubmit={(e) => {
            e.preventDefault()
            const form = new FormData(e.currentTarget)
            void navigate({
              search: {
                size,
                name: textValue(form, 'name'),
                type: textValue(form, 'type'),
              },
            })
          }}
          onReset={() => void navigate({ search: {} })}
        >
          <Input
            className="min-w-28 flex-1 @lg:max-w-60"
            type="search"
            name="name"
            aria-label="任务名称"
            placeholder="任务名称"
            defaultValue={params.name}
          />
          <div className="min-w-28 flex-1 *:w-full @lg:max-w-48 @lg:min-w-0 @lg:flex-none">
            <NativeSelect
              name="type"
              aria-label="调度类型"
              defaultValue={params.type ?? ''}
            >
              <option value="">全部类型</option>
              <option value="0">固定间隔</option>
              <option value="1">Cron</option>
            </NativeSelect>
          </div>
          <div className="flex items-center gap-1 @max-2xl:flex-1">
            <Button type="submit" variant="outline">
              <Search />
              查询
            </Button>
            <Button type="reset" variant="ghost">
              重置
            </Button>
          </div>
        </form>
        <DataTableViewOptions table={table} />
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
      ) : !query.data?.items.length ? (
        <Empty>暂无数据</Empty>
      ) : (
        <div className="@container/table overflow-hidden rounded-md border">
          <Table className="management-table">
            <TableHeader>
              <TableRow>
                {table.getFlatHeaders().map((header) => (
                  <DataTableColumnHeader key={header.id} header={header} />
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              {table.getRowModel().rows.map((entry) => {
                const row = entry.original
                const action = row.status ? '停用' : '启用'
                return (
                  <TableRow key={entry.id}>
                    {entry.getVisibleCells().map((cell) =>
                      cell.column.getIsPinned() === 'end' ? (
                        <TableCell key={cell.id} className="sticky-end">
                          <div className="table-actions">
                            {edit && <ScheduleEditor row={row} />}
                            {run && (
                              <AlertDialog>
                                <AlertDialogTrigger asChild>
                                  <Button
                                    type="button"
                                    variant="ghost"
                                    size="sm"
                                    disabled={busy}
                                  >
                                    立即执行
                                  </Button>
                                </AlertDialogTrigger>
                                <AlertDialogContent>
                                  <AlertDialogHeader>
                                    <AlertDialogTitle>
                                      立即执行
                                    </AlertDialogTitle>
                                    <AlertDialogDescription>{`确定要立即执行「${row.name}」吗？`}</AlertDialogDescription>
                                  </AlertDialogHeader>
                                  <AlertDialogFooter>
                                    <AlertDialogCancel>取消</AlertDialogCancel>
                                    <AlertDialogAction
                                      onClick={() => execute.mutate(row.id)}
                                    >
                                      立即执行
                                    </AlertDialogAction>
                                  </AlertDialogFooter>
                                </AlertDialogContent>
                              </AlertDialog>
                            )}
                            {edit && (
                              <AlertDialog>
                                <AlertDialogTrigger asChild>
                                  <Button
                                    type="button"
                                    size="sm"
                                    variant="ghost"
                                    disabled={busy}
                                  >
                                    {action}
                                  </Button>
                                </AlertDialogTrigger>
                                <AlertDialogContent>
                                  <AlertDialogHeader>
                                    <AlertDialogTitle>{`${action}定时任务`}</AlertDialogTitle>
                                    <AlertDialogDescription>{`确定要${action}「${row.name}」吗？`}</AlertDialogDescription>
                                  </AlertDialogHeader>
                                  <AlertDialogFooter>
                                    <AlertDialogCancel>取消</AlertDialogCancel>
                                    <AlertDialogAction
                                      variant={
                                        row.status ? 'destructive' : 'default'
                                      }
                                      disabled={busy}
                                      onClick={() => toggle.mutate(row.id)}
                                    >
                                      {action}
                                    </AlertDialogAction>
                                  </AlertDialogFooter>
                                </AlertDialogContent>
                              </AlertDialog>
                            )}
                            {del && (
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
                                      删除定时任务
                                    </AlertDialogTitle>
                                    <AlertDialogDescription>{`确定要删除「${row.name}」吗？`}</AlertDialogDescription>
                                  </AlertDialogHeader>
                                  <AlertDialogFooter>
                                    <AlertDialogCancel>取消</AlertDialogCancel>
                                    <AlertDialogAction
                                      variant="destructive"
                                      disabled={busy}
                                      onClick={() => remove.mutate(row.id)}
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
            </TableBody>
          </Table>
        </div>
      )}
      <DataTablePagination table={table} />
    </>
  )
}
