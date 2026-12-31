import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { getRouteApi } from '@tanstack/react-router'
import { createColumnHelper, useTable } from '@tanstack/react-table'
import { RefreshCw, Search } from 'lucide-react'
import { toast } from 'sonner'
import {
  disconnect,
  listSessions,
  type SessionRow,
  sessionsKey,
} from '@/api/logs/online'
import { DataTableColumnHeader } from '@/components/data-table/column-header'
import { actionColumn, sortedFeatures } from '@/components/data-table/options'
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
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog'
import { Badge } from '@/components/ui/badge'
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

const features = sortedFeatures
const col = createColumnHelper<typeof features, SessionRow>()
const columns = col.columns([
  col.accessor('username', {
    header: '用户名',
    size: 100,
    enableHiding: false,
    enableSorting: true,
  }),
  col.accessor('nickname', { header: '昵称', size: 92, enableSorting: true }),
  col.accessor('ip', { header: 'IP 地址', size: 119, enableSorting: true }),
  col.accessor('browser', {
    header: '浏览器',
    size: 122,
    enableSorting: true,
    cell: ({ getValue }) => <TextCell value={getValue()} />,
  }),
  col.accessor('os', {
    header: '操作系统',
    size: 132,
    enableSorting: true,
    cell: ({ getValue }) => <TextCell value={getValue()} />,
  }),
  col.accessor('device', {
    header: '设备',
    size: 120,
    enableSorting: true,
    cell: ({ getValue }) => <TextCell value={getValue()} />,
  }),
  col.accessor('status', {
    header: '状态',
    size: 83,
    enableSorting: true,
    cell: ({ getValue }) => (
      <Badge
        variant="outline"
        className={
          getValue() === 1 ? 'status-positive' : 'text-muted-foreground'
        }
      >
        {getValue() === 1 ? '在线' : '离线'}
      </Badge>
    ),
  }),
  col.accessor('last_login_time', {
    header: '登录时间',
    ...timeColumn,
    enableSorting: true,
  }),
  col.accessor('expire_time', {
    header: '过期时间',
    ...timeColumn,
    enableSorting: true,
  }),
  col.display(actionColumn),
])

const route = getRouteApi('/_admin/log/online')
export function Online() {
  const { username } = route.useSearch()
  const navigate = route.useNavigate()
  const query = useQuery({
    queryKey: [...sessionsKey, 'list', { username }],
    queryFn: ({ signal }) => listSessions({ username }, signal),
  })
  const table = useTable({
    initialState: {
      columnVisibility: { os: false, device: false, expire_time: false },
      columnPinning: { start: [], end: ['actions'] },
    },
    features,
    columns,
    data: query.data ?? [],
    getRowId: (row) => row.session_uuid,
    renderFallbackValue: '—',
    columnResizeMode: 'onChange',
    defaultColumn: {
      minSize: 76,
      maxSize: 540,
      enableSorting: false,
      sortFn: 'basic',
    },
    enableMultiSort: false,
  })
  const { sessionId } = usePermissions()
  const client = useQueryClient()
  const kick = useMutation({
    mutationFn: disconnect,
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: sessionsKey })
      toast.success('会话已撤销')
    },
    meta: { notifyError: true },
  })
  return (
    <>
      <header className="mb-5 flex flex-wrap items-center justify-between gap-2">
        <h1 className="page-title">在线用户</h1>
        <Button
          type="button"
          variant="outline"
          disabled={query.isFetching}
          onClick={() => void query.refetch()}
        >
          <RefreshCw className={query.isFetching ? 'animate-spin' : ''} />
          刷新
        </Button>
      </header>
      <div className="filter-bar">
        <form
          key={username}
          onReset={() => void navigate({ search: {} })}
          onSubmit={(e) => {
            e.preventDefault()
            void navigate({
              search: {
                username: textValue(new FormData(e.currentTarget), 'username'),
              },
            })
          }}
        >
          <Input
            className="max-w-60 flex-1"
            name="username"
            type="search"
            placeholder="用户名"
            aria-label="用户名"
            defaultValue={username}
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
                const row = entry.original
                const current = sessionId === row.session_uuid
                return (
                  <TableRow key={entry.id}>
                    {entry.getVisibleCells().map((cell) =>
                      cell.column.getIsPinned() === 'end' ? (
                        <TableCell
                          key={cell.id}
                          className="sticky-end text-right"
                        >
                          {current ? (
                            <span className="inline-flex min-h-8 items-center px-3 text-muted-foreground">
                              当前会话
                            </span>
                          ) : (
                            <AlertDialog>
                              <AlertDialogTrigger asChild>
                                <Button
                                  type="button"
                                  size="sm"
                                  variant="destructive-ghost"
                                  disabled={kick.isPending}
                                >
                                  {row.status === 1 ? '强制下线' : '撤销会话'}
                                </Button>
                              </AlertDialogTrigger>
                              <AlertDialogContent>
                                <AlertDialogHeader>
                                  <AlertDialogTitle>
                                    {row.status === 1 ? '强制下线' : '撤销会话'}
                                  </AlertDialogTitle>
                                  <AlertDialogDescription>{`确定要撤销 ${row.username} 在 ${row.ip} 的会话吗？`}</AlertDialogDescription>
                                </AlertDialogHeader>
                                <AlertDialogFooter>
                                  <AlertDialogCancel>取消</AlertDialogCancel>
                                  <AlertDialogAction
                                    variant="destructive"
                                    disabled={kick.isPending}
                                    onClick={() =>
                                      kick.mutate({
                                        id: row.id,
                                        session_uuid: row.session_uuid,
                                      })
                                    }
                                  >
                                    {row.status === 1 ? '强制下线' : '撤销会话'}
                                  </AlertDialogAction>
                                </AlertDialogFooter>
                              </AlertDialogContent>
                            </AlertDialog>
                          )}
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
