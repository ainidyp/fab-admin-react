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
  type DictionaryType,
  deleteType,
  listTypes,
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
import { textValue } from '@/utils/search'
import { TypeEditor } from './form.type'
import { Items } from './items'

const features = pagedOptions.features
const col = createColumnHelper<typeof features, DictionaryType>()
const columns = col.columns([
  col.accessor('name', {
    header: '字典名称',
    size: 175,
    enableHiding: false,
    enableSorting: true,
  }),
  col.accessor('code', {
    header: '字典编码',
    cell: ({ getValue }) => <TextCell value={getValue()} />,
    size: 174,
    enableSorting: true,
  }),
  col.accessor('remark', {
    cell: ({ getValue }) => <TextCell value={getValue()} />,
    header: '备注',
    size: 185,
  }),
  col.display(actionColumn),
])

const route = getRouteApi('/_admin/plugins/dict')
export function Dictionary() {
  const type = route.useSearch({ select: (search) => search.type_id })
  if (type == null) return <Types />
  return <Items key={type} id={type} />
}
function Types() {
  const { can } = usePermissions()
  const search = route.useSearch()
  const navigate = route.useNavigate()
  const { page = 1, size = 20, name, code } = search
  const params = { page, size, name, code }
  const query = useQuery({
    queryKey: ['dict-types', 'list', params],
    queryFn: ({ signal }) => listTypes(params, signal),
  })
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
  })
  const client = useQueryClient()
  const remove = useMutation({
    mutationFn: deleteType,
    onSuccess: (_, id) => {
      void client.invalidateQueries({ queryKey: ['dict-types', 'list'] })
      client.removeQueries({ queryKey: ['dict-types', id] })
      client.removeQueries({ queryKey: ['dict-items', id] })
      toast.success('字典已删除')
    },
    meta: { notifyError: true },
  })
  const lastPage = table.getPageCount() || 1
  if (query.data && page > lastPage)
    return (
      <Navigate
        replace
        to="/plugins/dict"
        search={{ name, code, size, page: lastPage }}
      />
    )
  return (
    <>
      <header className="mb-5 flex flex-wrap items-center justify-between gap-2">
        <h1 className="page-title">数据字典</h1>
        {can('dict:type:add') && <TypeEditor />}
      </header>
      <div className="filter-bar">
        <form
          key={JSON.stringify(search)}
          onSubmit={(e) => {
            e.preventDefault()
            const data = new FormData(e.currentTarget)
            void navigate({
              search: {
                size,
                name: textValue(data, 'name'),
                code: textValue(data, 'code'),
              },
            })
          }}
          onReset={() => void navigate({ search: {} })}
        >
          <Input
            className="min-w-28 flex-1 @lg:max-w-44"
            name="name"
            type="search"
            aria-label="字典名称"
            placeholder="字典名称"
            defaultValue={name}
          />
          <Input
            className="min-w-28 flex-1 @lg:max-w-44"
            name="code"
            type="search"
            aria-label="字典编码"
            placeholder="字典编码"
            defaultValue={code}
          />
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
                            {can('dict:type:edit') && <TypeEditor row={row} />}
                            <Button
                              type="button"
                              size="sm"
                              variant="ghost"
                              onClick={() =>
                                void navigate({
                                  search: {
                                    type_id: row.id,
                                    name,
                                    code,
                                    fromPage: search.page,
                                    fromSize: search.size,
                                  },
                                })
                              }
                            >
                              字典项
                            </Button>
                            {can('dict:type:del') && (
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
                                      删除字典
                                    </AlertDialogTitle>
                                    <AlertDialogDescription>{`确定要删除字典「${row.name}」吗？`}</AlertDialogDescription>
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
