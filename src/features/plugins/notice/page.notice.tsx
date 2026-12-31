import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { getRouteApi, Navigate } from '@tanstack/react-router'
import {
  createColumnHelper,
  functionalUpdate,
  useTable,
} from '@tanstack/react-table'
import { Search, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { deleteNotice, listNotices, type Notice } from '@/api/plugins/notice'
import { DataTableColumnHeader } from '@/components/data-table/column-header'
import { actionColumn, pagedOptions } from '@/components/data-table/options'
import { DataTablePagination } from '@/components/data-table/pagination'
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
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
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
import { NoticeEditor } from './form.notice'

const features = pagedOptions.features
const col = createColumnHelper<typeof features, Notice>()
const columns = col.columns([
  col.accessor('title', {
    header: '标题',
    size: 240,
    enableHiding: false,
    enableSorting: true,
  }),
  col.accessor('type', {
    header: '类型',
    size: 95,
    enableSorting: true,
    cell: ({ getValue }) => (getValue() ? '公告' : '通知'),
  }),
  col.accessor('status', {
    header: '状态',
    size: 104,
    enableSorting: true,
    cell: ({ getValue }) => (
      <Badge
        variant="outline"
        className={getValue() ? 'status-positive' : 'text-muted-foreground'}
      >
        {getValue() ? '显示' : '隐藏'}
      </Badge>
    ),
  }),
  col.accessor('created_time', {
    header: '创建时间',
    ...timeColumn,
    enableSorting: true,
  }),
  col.display(actionColumn),
])

const route = getRouteApi('/_admin/plugins/notice')
export function Notices() {
  const search = route.useSearch()
  const navigate = route.useNavigate()
  const { page = 1, size = 20, title, type, status } = search
  const params = { page, size, title, type, status }
  const query = useQuery({
    queryKey: ['notices', 'list', params],
    queryFn: ({ signal }) => listNotices(params, signal),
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
  const { can } = usePermissions()
  const client = useQueryClient()
  const remove = useMutation({
    mutationFn: deleteNotice,
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: ['notices'] })
      toast.success('通知公告已删除')
    },
    meta: { notifyError: true },
  })
  const lastPage = table.getPageCount() || 1
  if (query.data && page > lastPage)
    return (
      <Navigate
        to="/plugins/notice"
        replace
        search={{ ...params, page: lastPage }}
      />
    )
  return (
    <>
      <header className="mb-5 flex flex-wrap items-center justify-between gap-2">
        <h1 className="page-title">通知公告</h1>
        {can('sys:notice:add') && <NoticeEditor />}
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
                title: textValue(form, 'title'),
                type: textValue(form, 'type'),
                status: textValue(form, 'status'),
              },
            })
          }}
          onReset={() => void navigate({ search: {} })}
        >
          <Input
            className="min-w-28 flex-1 @lg:max-w-60"
            name="title"
            type="search"
            placeholder="标题"
            aria-label="标题"
            defaultValue={params.title}
          />
          <div className="min-w-28 flex-1 *:w-full @lg:max-w-48 @lg:min-w-0 @lg:flex-none">
            <NativeSelect
              name="type"
              aria-label="类型"
              defaultValue={params.type ?? ''}
            >
              <option value="">全部类型</option>
              <option value="0">通知</option>
              <option value="1">公告</option>
            </NativeSelect>
          </div>
          <div className="min-w-28 flex-1 *:w-full @lg:max-w-48 @lg:min-w-0 @lg:flex-none">
            <NativeSelect
              name="status"
              aria-label="筛选状态"
              defaultValue={params.status ?? ''}
            >
              <option value="">全部状态</option>
              <option value="1">显示</option>
              <option value="0">隐藏</option>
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
                            <Dialog>
                              <DialogTrigger asChild>
                                <Button type="button" size="sm" variant="ghost">
                                  详情
                                </Button>
                              </DialogTrigger>
                              <DialogContent
                                aria-describedby={undefined}
                                className="sm:max-w-2xl"
                              >
                                <DialogHeader>
                                  <DialogTitle className="max-h-28 overflow-auto wrap-anywhere">
                                    {row.title}
                                  </DialogTitle>
                                </DialogHeader>

                                <div className="min-h-0 space-y-4 overflow-y-auto wrap-anywhere whitespace-pre-wrap">
                                  {row.content}
                                </div>
                              </DialogContent>
                            </Dialog>
                            {can('sys:notice:edit') && (
                              <NoticeEditor row={row} />
                            )}
                            {can('sys:notice:del') && (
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
                                      删除通知公告
                                    </AlertDialogTitle>
                                    <AlertDialogDescription>{`确定要删除「${row.title}」吗？`}</AlertDialogDescription>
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
