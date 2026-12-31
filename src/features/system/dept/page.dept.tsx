import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { getRouteApi } from '@tanstack/react-router'
import {
  createColumnHelper,
  createExpandedRowModel,
  rowExpandingFeature,
  tableFeatures,
  useTable,
} from '@tanstack/react-table'
import { ChevronRight, Search, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { accountKey } from '@/api/auth/identity'
import {
  type Department,
  deleteDepartment,
  departmentsKey,
  departmentTree,
} from '@/api/system/dept'
import { userListKey } from '@/api/system/user'
import { DataTableColumnHeader } from '@/components/data-table/column-header'
import { actionColumn, columnFeatures } from '@/components/data-table/options'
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
import { DepartmentEditor } from './form.dept'

const features = tableFeatures({
  ...columnFeatures,
  rowExpandingFeature,
  expandedRowModel: createExpandedRowModel(),
})
const col = createColumnHelper<typeof features, Department>()
const columns = col.columns([
  col.accessor('name', {
    header: '部门名称',
    size: 208,
    minSize: 130,
    enableHiding: false,
    cell: ({ row, getValue }) => (
      <div
        className="flex items-center gap-1"
        style={{ paddingInlineStart: row.depth * 16 }}
      >
        {row.getCanExpand() ? (
          <Button
            type="button"
            variant="ghost"
            size="icon-xs"
            aria-label={`${row.getIsExpanded() ? '收起' : '展开'}${getValue()}`}
            aria-expanded={row.getIsExpanded()}
            onClick={row.getToggleExpandedHandler()}
          >
            <ChevronRight
              className={row.getIsExpanded() ? 'rotate-90' : undefined}
            />
          </Button>
        ) : (
          <span className="size-6 shrink-0" />
        )}

        <TextCell value={getValue()} />
      </div>
    ),
  }),
  col.accessor('leader', { header: '负责人', size: 111 }),
  col.accessor('phone', { header: '联系电话', size: 142 }),
  col.accessor('email', { header: '邮箱', size: 168 }),
  col.accessor('sort', {
    header: '排序',
    size: 76,
  }),
  col.accessor('status', {
    header: '状态',
    size: 86,
    cell: ({ getValue }) => (
      <Badge
        variant="outline"
        className={
          getValue() === 1 ? 'status-positive' : 'text-muted-foreground'
        }
      >
        {getValue() === 1 ? '启用' : '停用'}
      </Badge>
    ),
  }),
])
const withActions = [...columns, col.display(actionColumn)]

const route = getRouteApi('/_admin/system/dept')
export function Departments() {
  const { name, leader, phone, status } = route.useSearch()
  const search = { name, leader, phone, status }
  const navigate = route.useNavigate()
  const client = useQueryClient()
  const query = useQuery(departmentTree(search))
  const { can } = usePermissions()
  const create = can('sys:dept:add'),
    edit = can('sys:dept:edit'),
    remove = can('sys:dept:del')
  const actions = create || edit || remove
  const table = useTable({
    features,
    columns: actions ? withActions : columns,
    data: query.data ?? [],
    getRowId: (row) => String(row.id),
    renderFallbackValue: '—',
    columnResizeMode: 'onChange',
    defaultColumn: { minSize: 76, maxSize: 540 },
    getSubRows: (row) => row.children ?? undefined,
    initialState: {
      columnPinning: { start: [], end: ['actions'] },
      expanded: true,
    },
    autoResetExpanded: true,
  })
  const deletion = useMutation({
    mutationFn: deleteDepartment,
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: departmentsKey })
      void client.invalidateQueries({ queryKey: userListKey })
      void client.invalidateQueries({ queryKey: accountKey })
      toast.success('部门已删除')
    },
    meta: { notifyError: true },
  })

  return (
    <>
      <header className="mb-5 flex flex-wrap items-center justify-between gap-2">
        <h1 className="page-title">部门管理</h1>
        {create && <DepartmentEditor />}
      </header>
      <div className="filter-bar">
        <form
          key={JSON.stringify(search)}
          onSubmit={(e) => {
            e.preventDefault()
            const f = new FormData(e.currentTarget)
            void navigate({
              search: {
                name: textValue(f, 'name'),
                leader: textValue(f, 'leader'),
                phone: textValue(f, 'phone'),
                status: textValue(f, 'status'),
              },
            })
          }}
          onReset={() => {
            void navigate({ search: {} })
          }}
        >
          <Input
            className="min-w-28 flex-1 @lg:max-w-36"
            type="search"
            name="name"
            aria-label="部门名称"
            placeholder="部门名称"
            defaultValue={search.name}
          />
          <Input
            className="min-w-28 flex-1 @lg:max-w-36"
            type="search"
            name="leader"
            aria-label="负责人"
            placeholder="负责人"
            defaultValue={search.leader}
          />
          <Input
            className="min-w-28 flex-1 @lg:max-w-36"
            type="search"
            name="phone"
            aria-label="联系电话"
            placeholder="联系电话"
            defaultValue={search.phone}
          />
          <div className="min-w-28 flex-1 *:w-full @lg:max-w-48 @lg:min-w-0 @lg:flex-none">
            <NativeSelect
              name="status"
              aria-label="筛选状态"
              defaultValue={search.status ?? ''}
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
      ) : !query.data?.length ? (
        <Empty>暂无数据</Empty>
      ) : (
        <div className="@container/table overflow-hidden rounded-md border">
          <Table className="management-table">
            <TableHeader>
              <TableRow>
                {table.getFlatHeaders().map((header) => (
                  <DataTableColumnHeader
                    key={header.id}
                    header={header}
                    pageOnly={false}
                  />
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              {table.getRowModel().rows.map((entry) => {
                const r = entry.original
                return (
                  <TableRow key={entry.id}>
                    {entry.getVisibleCells().map((cell) =>
                      cell.column.getIsPinned() === 'end' ? (
                        <TableCell key={cell.id} className="sticky-end">
                          <div className="table-actions">
                            {edit && <DepartmentEditor row={r} />}
                            {create && <DepartmentEditor parent={r.id} />}
                            {remove && (
                              <AlertDialog>
                                <AlertDialogTrigger asChild>
                                  <Button
                                    type="button"
                                    variant="destructive-ghost"
                                    size="icon-sm"
                                    disabled={deletion.isPending}
                                    title="删除"
                                    aria-label="删除"
                                  >
                                    <Trash2 />
                                  </Button>
                                </AlertDialogTrigger>
                                <AlertDialogContent>
                                  <AlertDialogHeader>
                                    <AlertDialogTitle>
                                      删除部门
                                    </AlertDialogTitle>
                                    <AlertDialogDescription>{`确定要删除部门「${r.name}」吗？`}</AlertDialogDescription>
                                  </AlertDialogHeader>
                                  <AlertDialogFooter>
                                    <AlertDialogCancel>取消</AlertDialogCancel>
                                    <AlertDialogAction
                                      variant="destructive"
                                      onClick={() => deletion.mutate(r.id)}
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
    </>
  )
}
