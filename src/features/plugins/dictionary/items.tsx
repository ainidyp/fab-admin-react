import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { getRouteApi, Navigate } from '@tanstack/react-router'
import {
  createColumnHelper,
  functionalUpdate,
  useTable,
} from '@tanstack/react-table'
import { ArrowLeft, Search, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import {
  type DictionaryItem,
  deleteItem,
  dictionaryTitle,
  listItems,
} from '@/api/plugins/dictionary'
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
import { type Id, responseErrorMessage } from '@/lib/http/schema'
import { textValue } from '@/utils/search'
import { ItemEditor } from './form.item'

const dictionaryColors: Record<string, string> = {
  success: '#16a34a',
  error: '#dc2626',
  processing: '#2563eb',
  warning: '#d97706',
  default: '#94a3b8',
  volcano: '#f97316',
  geekblue: '#4f46e5',
}

const features = pagedOptions.features
const col = createColumnHelper<typeof features, DictionaryItem>()
const columns = col.columns([
  col.accessor('label', {
    header: '标签',
    cell: ({ getValue }) => <TextCell value={getValue()} />,
    size: 129,
    enableHiding: false,
    enableSorting: true,
  }),
  col.accessor('value', {
    header: '值',
    cell: ({ getValue }) => <TextCell value={getValue()} />,
    size: 131,
    enableSorting: true,
  }),
  col.accessor('color', {
    header: '颜色',
    size: 139,
    cell: ({ row: { original: row } }) =>
      row.color ? (
        <span className="inline-flex items-center gap-2">
          <span
            className="size-3 rounded-full border"
            style={{
              backgroundColor: dictionaryColors[row.color] ?? row.color,
            }}
          />
          {row.color}
        </span>
      ) : (
        '—'
      ),
  }),
  col.accessor('sort', { header: '排序', size: 96, enableSorting: true }),
  col.accessor('status', {
    header: '状态',
    size: 98,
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
])
const withActions = [...columns, col.display(actionColumn)]

const route = getRouteApi('/_admin/plugins/dict')
export function Items({ id }: { id: Id }) {
  const search = route.useSearch()
  const navigate = route.useNavigate()
  const {
    page = 1,
    size = 20,
    name,
    code,
    fromPage,
    fromSize,
    label,
    value,
    status,
  } = search
  const parent = { name, code, fromPage, fromSize, type_id: id }
  const params = { page, size, type_id: id, label, value, status }
  const title = useQuery({
    queryKey: ['dict-types', id],
    queryFn: ({ signal }) => dictionaryTitle(id, signal),
  })
  const query = useQuery({
    queryKey: ['dict-items', id, params],
    queryFn: ({ signal }) => listItems(params, signal),
  })
  const pagination = { pageIndex: page - 1, pageSize: size }
  const { can } = usePermissions()
  const edit = can('dict:data:edit'),
    del = can('dict:data:del')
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
        search: { ...parent, ...params, page: pageIndex + 1, size: pageSize },
      })
    },
    getRowId: (row) => String(row.id),
  })
  const client = useQueryClient()
  const remove = useMutation({
    mutationFn: deleteItem,
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: ['dict-items', id] })
      toast.success('字典项已删除')
    },
    meta: { notifyError: true },
  })
  const lastPage = table.getPageCount() || 1
  if (query.data && page > lastPage)
    return (
      <Navigate
        replace
        to="/plugins/dict"
        search={{ ...parent, ...params, page: lastPage }}
      />
    )
  return (
    <>
      <Button
        type="button"
        className="mb-3"
        variant="ghost"
        onClick={() =>
          void navigate({
            search: { name, code, page: fromPage, size: fromSize },
          })
        }
      >
        <ArrowLeft />
        数据字典
      </Button>
      {title.isPending ? (
        <Empty>
          <Spinner />
        </Empty>
      ) : title.error ? (
        <Empty role="alert">
          {responseErrorMessage(title.error)}
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => void title.refetch()}
          >
            重试
          </Button>
        </Empty>
      ) : (
        <>
          <header className="mb-5 flex flex-wrap items-center justify-between gap-2">
            <h1 className="page-title">{title.data ?? '字典项'}</h1>
            {can('dict:data:add') && <ItemEditor id={id} />}
          </header>
          <div className="filter-bar">
            <form
              key={JSON.stringify(search)}
              onSubmit={(e) => {
                e.preventDefault()
                const data = new FormData(e.currentTarget)
                void navigate({
                  search: {
                    ...parent,
                    size,
                    label: textValue(data, 'label'),
                    value: textValue(data, 'value'),
                    status: textValue(data, 'status'),
                  },
                })
              }}
              onReset={() => void navigate({ search: parent })}
            >
              <Input
                className="min-w-28 flex-1 @lg:max-w-44"
                name="label"
                type="search"
                aria-label="标签"
                placeholder="标签"
                defaultValue={label}
              />
              <Input
                className="min-w-28 flex-1 @lg:max-w-44"
                name="value"
                type="search"
                aria-label="值"
                placeholder="值"
                defaultValue={value}
              />
              <div className="min-w-28 flex-1 *:w-full @lg:max-w-48 @lg:min-w-0 @lg:flex-none">
                <NativeSelect
                  name="status"
                  aria-label="筛选状态"
                  defaultValue={status ?? ''}
                >
                  <option value="">全部状态</option>
                  <option value="1">启用</option>
                  <option value="0">停用</option>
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
                    return (
                      <TableRow key={entry.id}>
                        {entry.getVisibleCells().map((cell) =>
                          cell.column.getIsPinned() === 'end' ? (
                            <TableCell key={cell.id} className="sticky-end">
                              <div className="table-actions">
                                {edit && <ItemEditor row={row} id={id} />}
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
                                          删除字典项
                                        </AlertDialogTitle>
                                        <AlertDialogDescription>{`确定要删除字典项「${row.label}」吗？`}</AlertDialogDescription>
                                      </AlertDialogHeader>
                                      <AlertDialogFooter>
                                        <AlertDialogCancel>
                                          取消
                                        </AlertDialogCancel>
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
      )}
    </>
  )
}
