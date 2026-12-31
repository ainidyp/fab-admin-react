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
import { accessKey } from '@/api/auth/identity'
import {
  deleteMenu,
  type MenuItem,
  menusKey,
  systemMenus,
} from '@/api/system/menu'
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
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip'
import { usePermissions } from '@/hooks/use-session'
import { responseErrorMessage } from '@/lib/http/schema'
import { menuIcon } from '@/navigation/icons'
import { resolveMenuTitle } from '@/navigation/menu'
import { textValue } from '@/utils/search'
import { MenuEditor } from './form.menu'
import { menuTypes } from './schema.menu'

const features = tableFeatures({
  ...columnFeatures,
  rowExpandingFeature,
  expandedRowModel: createExpandedRowModel(),
})
const col = createColumnHelper<typeof features, MenuItem>()
const columns = col.columns([
  col.accessor((node) => resolveMenuTitle(node.title, node.path), {
    id: 'title',
    header: '菜单标题',
    size: 222,
    minSize: 142,
    enableHiding: false,
    cell: ({ row, getValue }) => {
      const Icon = menuIcon(row.original.icon, row.original.type === 0)
      return (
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
          {row.original.icon && (
            <Icon
              aria-hidden
              className="size-4 shrink-0 text-muted-foreground"
            />
          )}
          <span className="truncate">{getValue()}</span>
        </div>
      )
    },
  }),
  col.accessor('type', {
    header: '类型',
    size: 87,
    cell: ({ getValue }) => {
      const type = getValue()
      return menuTypes[type] ?? type
    },
  }),
  col.accessor('path', {
    cell: ({ getValue }) => <TextCell value={getValue()} />,
    header: '路由地址',
    size: 158,
  }),
  col.accessor('perms', {
    cell: ({ getValue }) => <TextCell value={getValue()} />,
    header: '权限码',
    size: 154,
  }),
  col.accessor('sort', {
    header: '排序',
    size: 76,
  }),
  col.accessor('status', {
    header: '状态',
    size: 86,
    cell: ({ getValue }) => {
      const status = getValue()
      return (
        <Badge
          variant="outline"
          className={status ? 'status-positive' : 'text-muted-foreground'}
        >
          {status ? '启用' : '停用'}
        </Badge>
      )
    },
  }),
])
const withActions = [...columns, col.display(actionColumn)]

const route = getRouteApi('/_admin/system/menu')
export function Menus() {
  const { title, status } = route.useSearch()
  const search = { title, status }
  const navigate = route.useNavigate()
  const query = useQuery(systemMenus(search))
  const { can } = usePermissions()
  const add = can('sys:menu:add'),
    edit = can('sys:menu:edit'),
    del = can('sys:menu:del')
  const actions = add || edit || del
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
  const client = useQueryClient()
  const remove = useMutation({
    mutationFn: deleteMenu,
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: menusKey })
      void client.invalidateQueries({ queryKey: accessKey })
      toast.success('菜单已删除')
    },
    meta: { notifyError: true },
  })

  return (
    <>
      <header className="mb-5 flex flex-wrap items-center justify-between gap-2">
        <h1 className="page-title">菜单管理</h1>
        {add && <MenuEditor />}
      </header>
      <div className="filter-bar">
        <form
          key={JSON.stringify(search)}
          onSubmit={(e) => {
            e.preventDefault()
            const form = new FormData(e.currentTarget)
            void navigate({
              search: {
                title: textValue(form, 'title'),
                status: textValue(form, 'status'),
              },
            })
          }}
          onReset={() => {
            void navigate({ search: {} })
          }}
        >
          <Input
            className="min-w-28 flex-1 @lg:max-w-60"
            name="title"
            type="search"
            aria-label="菜单标题"
            placeholder="菜单标题"
            defaultValue={search.title}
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
                const node = entry.original
                const title = resolveMenuTitle(node.title, node.path)
                return (
                  <TableRow key={entry.id}>
                    {entry.getVisibleCells().map((cell) =>
                      cell.column.getIsPinned() === 'end' ? (
                        <TableCell key={cell.id} className="sticky-end">
                          <div className="table-actions">
                            {edit && <MenuEditor row={node} />}
                            {add &&
                              (node.type === 2 ? (
                                <Tooltip>
                                  <TooltipTrigger asChild>
                                    <span className="inline-flex">
                                      <Button
                                        type="button"
                                        size="sm"
                                        variant="ghost"
                                        disabled
                                        aria-description="按钮类型不能新增下级"
                                      >
                                        新增下级
                                      </Button>
                                    </span>
                                  </TooltipTrigger>
                                  <TooltipContent>
                                    按钮类型不能新增下级
                                  </TooltipContent>
                                </Tooltip>
                              ) : (
                                <MenuEditor parent={node.id} />
                              ))}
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
                                      删除菜单
                                    </AlertDialogTitle>
                                    <AlertDialogDescription>{`确定要删除菜单「${title}」吗？`}</AlertDialogDescription>
                                  </AlertDialogHeader>
                                  <AlertDialogFooter>
                                    <AlertDialogCancel>取消</AlertDialogCancel>
                                    <AlertDialogAction
                                      variant="destructive"
                                      onClick={() => remove.mutate(node.id)}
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
