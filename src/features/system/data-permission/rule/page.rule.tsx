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
  deleteRule,
  listRules,
  type Rule,
  rulesKey,
  templateVariables,
} from '@/api/system/data-rule'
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
import { RuleEditor } from './form.rule'
import { expressions, fieldName, modelName, variableNotes } from './schema.rule'

const features = pagedOptions.features
const col = createColumnHelper<typeof features, Rule>()

const route = getRouteApi('/_admin/system/data-rule')
export function Rules() {
  const search = route.useSearch()
  const navigate = route.useNavigate()
  const { page = 1, size = 20, name } = search
  const params = { page, size, name }
  const query = useQuery({
    queryKey: [...rulesKey, 'list', params],
    queryFn: ({ signal }) => listRules(params, signal),
  })
  const variables = useQuery(templateVariables)
  const columns = col.columns([
    col.accessor('name', {
      header: '规则名称',
      size: 182,
      cell: ({ getValue }) => <TextCell value={getValue()} />,
      enableHiding: false,
      enableSorting: true,
    }),
    col.accessor('operator', {
      header: '逻辑关系',
      size: 108,
      enableSorting: true,
      cell: ({ getValue }) => ['AND', 'OR'][getValue()] ?? getValue(),
    }),
    col.accessor('model', {
      header: '模型',
      size: 102,
      enableSorting: true,
      cell: ({ getValue }) => (
        <TextCell value={getValue()}>{modelName(getValue())}</TextCell>
      ),
    }),
    col.accessor('column', {
      header: '字段',
      size: 130,
      enableSorting: true,
      cell: ({ getValue }) => (
        <TextCell value={getValue()}>{fieldName(getValue())}</TextCell>
      ),
    }),
    col.accessor('expression', {
      header: '操作符',
      size: 96,
      enableSorting: true,
      cell: ({ getValue }) => (
        <code>{expressions[getValue()]?.symbol ?? getValue()}</code>
      ),
    }),
    col.accessor('value', {
      header: '比较值',
      size: 164,
      cell: ({ row, getValue }) => (
        <TextCell
          value={getValue()}
          description={variableNotes(row.original, variables.data ?? [])}
        >
          <code>{getValue()}</code>
        </TextCell>
      ),
    }),
  ])
  const withActions = [...columns, col.display(actionColumn)]

  const pagination = { pageIndex: page - 1, pageSize: size }
  const { can } = usePermissions()
  const edit = can('data:rule:edit'),
    del = can('data:rule:del')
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
    mutationFn: deleteRule,
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: rulesKey })

      toast.success('规则已删除')
    },
    meta: { notifyError: true },
  })
  const lastPage = table.getPageCount() || 1
  if (query.data && page > lastPage)
    return (
      <Navigate
        to="/system/data-rule"
        replace
        search={{ ...params, page: lastPage }}
      />
    )
  return (
    <>
      <header className="mb-5 flex flex-wrap items-center justify-between gap-2">
        <h1 className="page-title">数据规则</h1>
        {can('data:rule:add') && <RuleEditor />}
      </header>
      <div className="filter-bar">
        <form
          key={JSON.stringify(search)}
          onSubmit={(e) => {
            e.preventDefault()
            void navigate({
              search: {
                size,
                name: textValue(new FormData(e.currentTarget), 'name'),
              },
            })
          }}
          onReset={() => void navigate({ search: {} })}
        >
          <Input
            className="max-w-60 flex-1"
            name="name"
            type="search"
            aria-label="规则名称"
            placeholder="规则名称"
            defaultValue={name}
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
                            {edit && <RuleEditor row={row} />}
                            {del && (
                              <AlertDialog>
                                <AlertDialogTrigger asChild>
                                  <Button
                                    type="button"
                                    size="icon-sm"
                                    variant="destructive-ghost"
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
                                      删除规则
                                    </AlertDialogTitle>
                                    <AlertDialogDescription>{`确定要删除规则「${row.name}」吗？`}</AlertDialogDescription>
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
