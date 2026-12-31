import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { getRouteApi, Navigate } from '@tanstack/react-router'
import {
  createColumnHelper,
  functionalUpdate,
  useTable,
} from '@tanstack/react-table'
import { Ellipsis, Search } from 'lucide-react'
import { useRef, useState } from 'react'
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
import { TextCell } from '@/components/data-table/text-cell'
import { timeColumn } from '@/components/data-table/time-column'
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
} from '@/components/ui/alert-dialog'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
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
import { ScheduleDetails } from './details.manage'
import { periodLabel, scheduleType } from './display.manage'
import { ScheduleEditor } from './form.manage'

const features = pagedOptions.features
const col = createColumnHelper<typeof features, Schedule>()
const columns = col.columns([
  col.accessor('name', {
    header: '任务名称',
    size: 190,
    enableHiding: false,
    enableSorting: true,
    cell: ({ getValue }) => <TextCell value={getValue()} />,
  }),
  col.accessor('type', {
    header: '调度类型',
    size: 108,
    enableSorting: true,
    cell: ({ getValue }) => scheduleType(getValue()),
  }),
  col.accessor(periodLabel, {
    header: '调度配置',
    size: 184,
    id: 'period',
    cell: ({ row, getValue }) =>
      row.original.type === 1 ? (
        <TextCell value={getValue()}>
          <code>{getValue()}</code>
        </TextCell>
      ) : (
        getValue()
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
    ...timeColumn,
    enableSorting: true,
  }),
  col.display(actionColumn),
])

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
                const actions: Command[] = []
                if (run)
                  actions.push({
                    label: '立即执行',
                    submit: () => execute.mutate(row.id),
                  })
                if (edit)
                  actions.push({
                    label: row.status ? '停用' : '启用',
                    destructive: !!row.status,
                    submit: () => toggle.mutate(row.id),
                  })
                if (del)
                  actions.push({
                    label: '删除',
                    destructive: true,
                    submit: () => remove.mutate(row.id),
                  })
                return (
                  <TableRow key={entry.id}>
                    {entry.getVisibleCells().map((cell) =>
                      cell.column.getIsPinned() === 'end' ? (
                        <TableCell key={cell.id} className="sticky-end">
                          <div className="table-actions">
                            <ScheduleDetails row={row} />
                            {edit && <ScheduleEditor row={row} />}
                            {actions.length > 0 && (
                              <ScheduleCommands
                                name={row.name}
                                actions={actions}
                                busy={busy}
                              />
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

type Command = {
  label: '立即执行' | '启用' | '停用' | '删除'
  destructive?: boolean
  submit: () => void
}

function ScheduleCommands({
  name,
  actions,
  busy,
}: {
  name: string
  actions: Command[]
  busy: boolean
}) {
  const [selected, setSelected] = useState<Command['label']>()
  const trigger = useRef<HTMLButtonElement>(null)
  const command = actions.find((item) => item.label === selected)
  const first = actions[0]
  return (
    <>
      {actions.length === 1 ? (
        <Button
          ref={trigger}
          type="button"
          size="sm"
          variant={first.destructive ? 'destructive-ghost' : 'ghost'}
          disabled={busy}
          onClick={() => setSelected(first.label)}
        >
          {first.label}
        </Button>
      ) : (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              ref={trigger}
              type="button"
              size="icon-sm"
              variant="ghost"
              disabled={busy}
              aria-label="更多操作"
            >
              <Ellipsis />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent
            align="end"
            onCloseAutoFocus={(event) => {
              if (command) event.preventDefault()
            }}
          >
            {actions.map((item) => (
              <DropdownMenuItem
                key={item.label}
                variant={item.destructive ? 'destructive' : 'default'}
                disabled={busy}
                onSelect={() => setSelected(item.label)}
              >
                {item.label}
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
      )}
      {command && (
        <AlertDialog
          open
          onOpenChange={(open) => {
            if (!open) setSelected(undefined)
          }}
        >
          <AlertDialogContent
            onCloseAutoFocus={(event) => {
              event.preventDefault()
              trigger.current?.focus()
            }}
          >
            <AlertDialogHeader>
              <AlertDialogTitle>{command.label}定时任务</AlertDialogTitle>
              <AlertDialogDescription className="wrap-anywhere">
                确定要{command.label}「{name}」吗？
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>取消</AlertDialogCancel>
              <AlertDialogAction
                variant={command.destructive ? 'destructive' : 'default'}
                disabled={busy}
                onClick={command.submit}
              >
                {command.label}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      )}
    </>
  )
}
