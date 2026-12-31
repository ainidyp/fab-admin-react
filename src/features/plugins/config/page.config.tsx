import { Autocomplete } from '@base-ui/react/autocomplete'
import { useForm } from '@tanstack/react-form'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { getRouteApi, Navigate } from '@tanstack/react-router'
import {
  createColumnHelper,
  functionalUpdate,
  useTable,
} from '@tanstack/react-table'
import { Search, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { type Config, deleteConfig, listConfigs } from '@/api/plugins/config'
import { DataTableColumnHeader } from '@/components/data-table/column-header'
import { actionColumn, pagedOptions } from '@/components/data-table/options'
import { DataTablePagination } from '@/components/data-table/pagination'
import { TextCell } from '@/components/data-table/text-cell'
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
import { Empty } from '@/components/ui/empty'
import { Input } from '@/components/ui/input'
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
import { display, groups } from './display.config'
import { ConfigEditor } from './form.config'

const features = pagedOptions.features
const col = createColumnHelper<typeof features, Config>()
const columns = col.columns([
  col.accessor('name', {
    header: '名称',
    size: 144,
    enableHiding: false,
    enableSorting: true,
  }),
  col.accessor('type', {
    header: '类型',
    size: 116,
    enableSorting: true,
    cell: ({ getValue }) => {
      const type = getValue()
      return type ? (groups[type] ?? type) : '—'
    },
  }),
  col.accessor('key', {
    header: '参数键',
    size: 200,
    enableSorting: true,
    cell: ({ getValue }) => (
      <TextCell value={getValue()}>
        <code>{getValue()}</code>
      </TextCell>
    ),
  }),
  col.accessor(display, {
    header: '参数值',
    size: 156,
    id: 'value',
    cell: ({ getValue }) => <TextCell value={getValue()} />,
  }),
  col.accessor('is_frontend', {
    header: '前端参数',
    size: 110,
    enableSorting: true,
    cell: ({ getValue }) => (getValue() ? '是' : '否'),
  }),
])
const withActions = [...columns, col.display(actionColumn)]

const route = getRouteApi('/_admin/plugins/config')
export function Configs() {
  const search = route.useSearch()
  const navigate = route.useNavigate()
  const { page = 1, size = 20, name, type } = search
  const params = { page, size, name, type }
  const query = useQuery({
    queryKey: ['configs', 'list', params],
    queryFn: ({ signal }) => listConfigs(params, signal),
  })
  const pagination = { pageIndex: page - 1, pageSize: size }
  const { can } = usePermissions()
  const edit = can('sys:config:edit'),
    del = can('sys:config:del')
  const table = useTable({
    ...pagedOptions,
    features,
    columns: edit || del ? withActions : columns,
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
  const remove = useMutation({
    mutationFn: deleteConfig,
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: ['configs'] })
      toast.success('参数已删除')
    },
    meta: { notifyError: true },
  })
  const lastPage = table.getPageCount() || 1
  if (query.data && page > lastPage)
    return (
      <Navigate
        to="/plugins/config"
        replace
        search={{ ...params, page: lastPage }}
      />
    )
  return (
    <>
      <header className="mb-5 flex flex-wrap items-center justify-between gap-2">
        <h1 className="page-title">参数配置</h1>
        {can('sys:config:add') && <ConfigEditor />}
      </header>
      <div className="filter-bar">
        <ConfigFilters key={JSON.stringify(search)} />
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
                return (
                  <TableRow key={entry.id}>
                    {entry.getVisibleCells().map((cell) =>
                      cell.column.getIsPinned() === 'end' ? (
                        <TableCell key={cell.id} className="sticky-end">
                          <div className="table-actions">
                            {edit && <ConfigEditor row={row} />}
                            {del && (
                              <AlertDialog>
                                <AlertDialogTrigger asChild>
                                  <Button
                                    type="button"
                                    variant="destructive-ghost"
                                    size="icon-sm"
                                    disabled={remove.isPending}
                                    title="删除"
                                    aria-label="删除"
                                  >
                                    <Trash2 />
                                  </Button>
                                </AlertDialogTrigger>
                                <AlertDialogContent>
                                  <AlertDialogHeader>
                                    <AlertDialogTitle>
                                      删除参数
                                    </AlertDialogTitle>
                                    <AlertDialogDescription>{`确定要删除参数「${row.name}」吗？`}</AlertDialogDescription>
                                  </AlertDialogHeader>
                                  <AlertDialogFooter>
                                    <AlertDialogCancel>取消</AlertDialogCancel>
                                    <AlertDialogAction
                                      variant="destructive"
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

function ConfigFilters() {
  const { name, type, size = 20 } = route.useSearch()
  const navigate = route.useNavigate()
  const filters = useForm({
    defaultValues: { name: name ?? '', type: type ?? '' },
    onSubmit: ({ value }) =>
      navigate({
        search: {
          size,
          name: value.name.trim() || undefined,
          type: value.type.trim() || undefined,
        },
      }),
  })

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault()
        void filters.handleSubmit()
      }}
      onReset={(event) => {
        event.preventDefault()
        filters.reset({ name: '', type: '' })
        void navigate({ search: {} })
      }}
    >
      <filters.Field name="name">
        {(field) => (
          <Input
            className="min-w-28 flex-1 @lg:max-w-44"
            name="name"
            type="search"
            placeholder="名称"
            aria-label="名称"
            value={field.state.value}
            onChange={(event) => field.handleChange(event.target.value)}
          />
        )}
      </filters.Field>
      <filters.Field name="type">
        {(field) => (
          <Autocomplete.Root
            items={Object.keys(groups)}
            value={field.state.value}
            onValueChange={(value) => field.handleChange(value)}
            filter={(code, q) =>
              `${code} ${groups[code] ?? ''}`
                .toLowerCase()
                .includes(q.toLowerCase())
            }
          >
            <Autocomplete.Input
              name="type"
              aria-label="类型"
              placeholder="类型"
              className="min-w-28 flex-1 @lg:max-w-44"
              render={<Input />}
            />
            <Autocomplete.Portal>
              <Autocomplete.Positioner
                sideOffset={4}
                className="z-50 w-(--anchor-width)"
              >
                <Autocomplete.Popup className="pointer-events-auto max-h-[min(16rem,var(--available-height))] overflow-auto rounded-md border bg-popover p-1 text-popover-foreground shadow-md data-empty:hidden">
                  <Autocomplete.List>
                    {(code: string) => (
                      <Autocomplete.Item
                        key={code}
                        value={code}
                        className="flex cursor-default flex-wrap items-center justify-between gap-1 rounded-sm px-2 py-1.5 text-sm wrap-anywhere data-highlighted:bg-accent"
                      >
                        <span>{code}</span>
                        <span className="text-xs text-muted-foreground">
                          {groups[code]}
                        </span>
                      </Autocomplete.Item>
                    )}
                  </Autocomplete.List>
                </Autocomplete.Popup>
              </Autocomplete.Positioner>
            </Autocomplete.Portal>
          </Autocomplete.Root>
        )}
      </filters.Field>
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
  )
}
