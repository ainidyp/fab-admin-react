import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { getRouteApi, Navigate } from '@tanstack/react-router'
import {
  createColumnHelper,
  functionalUpdate,
  useTable,
} from '@tanstack/react-table'
import { Search, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { identityKey } from '@/api/auth/identity'
import {
  deleteRole,
  getRoles,
  type Role,
  roleListKey,
  rolesKey,
} from '@/api/system/role'
import { userListKey } from '@/api/system/user'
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
import { responseErrorMessage } from '@/lib/http/schema'
import { textValue } from '@/utils/search'
import { RoleEditor } from './form.role'
import { MenuGrants } from './menu-grants'
import { ScopeGrants } from './scope-grants'

const features = pagedOptions.features
const col = createColumnHelper<typeof features, Role>()
const columns = col.columns([
  col.accessor('name', {
    header: '角色名称',
    cell: ({ getValue }) => <TextCell value={getValue()} />,
    size: 176,
    enableHiding: false,
    enableSorting: true,
  }),
  col.accessor('is_filter_scopes', {
    header: '按数据范围过滤',
    size: 156,
    enableSorting: true,
    cell: ({ getValue }) => (getValue() ? '开启' : '关闭'),
  }),
  col.accessor('status', {
    header: '状态',
    size: 96,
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
  col.accessor('remark', {
    cell: ({ getValue }) => <TextCell value={getValue()} />,
    header: '备注',
    size: 176,
  }),
])
const withActions = [...columns, col.display(actionColumn)]

const route = getRouteApi('/_admin/system/role')
export function Roles() {
  const search = route.useSearch()
  const navigate = route.useNavigate()
  const { page = 1, size = 20, name, status } = search
  const params = { page, size, name, status }
  const query = useQuery({
    queryKey: [...roleListKey, params],
    queryFn: ({ signal }) => getRoles(params, signal),
  })
  const pagination = { pageIndex: page - 1, pageSize: size }
  const { can } = usePermissions()
  const edit = can('sys:role:edit')
  const authorize = can('sys:role:menu:edit')
  const scopes = can('sys:role:scope:edit')
  const del = can('sys:role:del')
  const hasActions = edit || authorize || scopes || del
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
  const remove = useMutation({
    mutationFn: deleteRole,
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: rolesKey })
      void client.invalidateQueries({ queryKey: userListKey })

      void client.invalidateQueries({ queryKey: identityKey })
      toast.success('角色已删除')
    },
    meta: { notifyError: true },
  })
  const lastPage = table.getPageCount() || 1
  if (query.data && page > lastPage)
    return (
      <Navigate
        replace
        to="/system/role"
        search={{ ...params, page: lastPage }}
      />
    )
  return (
    <>
      <header className="mb-5 flex flex-wrap items-center justify-between gap-2">
        <h1 className="page-title">角色管理</h1>
        {can('sys:role:add') && <RoleEditor />}
      </header>
      <div className="filter-bar">
        <form
          key={JSON.stringify(search)}
          onSubmit={(e) => {
            e.preventDefault()
            const f = new FormData(e.currentTarget)
            void navigate({
              search: {
                size,
                name: textValue(f, 'name'),
                status: textValue(f, 'status'),
              },
            })
          }}
          onReset={() => void navigate({ search: {} })}
        >
          <Input
            className="min-w-28 flex-1 @lg:max-w-60"
            name="name"
            type="search"
            placeholder="角色名称"
            aria-label="角色名称"
            defaultValue={params.name}
          />
          <div className="min-w-28 flex-1 *:w-full @lg:max-w-48 @lg:min-w-0 @lg:flex-none">
            <NativeSelect
              name="status"
              aria-label="筛选状态"
              defaultValue={params.status ?? ''}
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
                            {edit && <RoleEditor row={row} />}
                            {authorize && <MenuGrants role={row} />}
                            {scopes && <ScopeGrants role={row} />}
                            {del && (
                              <AlertDialog>
                                <AlertDialogTrigger asChild>
                                  <Button
                                    type="button"
                                    variant="destructive-ghost"
                                    size="icon-sm"
                                    title="删除"
                                    aria-label="删除"
                                    disabled={remove.isPending}
                                  >
                                    <Trash2 />
                                  </Button>
                                </AlertDialogTrigger>
                                <AlertDialogContent>
                                  <AlertDialogHeader>
                                    <AlertDialogTitle>
                                      删除角色
                                    </AlertDialogTitle>
                                    <AlertDialogDescription>{`确定要删除角色「${row.name}」吗？`}</AlertDialogDescription>
                                  </AlertDialogHeader>
                                  <AlertDialogFooter>
                                    <AlertDialogCancel>取消</AlertDialogCancel>
                                    <AlertDialogAction
                                      variant="destructive"
                                      disabled={remove.isPending}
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
