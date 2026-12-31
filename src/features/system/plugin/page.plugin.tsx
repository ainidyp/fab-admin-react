import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { createColumnHelper, useTable } from '@tanstack/react-table'
import { toast } from 'sonner'
import {
  changeStatus,
  downloadPlugin,
  listPlugins,
  type PluginInfo,
  pluginsChanged,
  uninstall,
} from '@/api/system/plugin'
import { DataTableColumnHeader } from '@/components/data-table/column-header'
import { actionColumn, sortedFeatures } from '@/components/data-table/options'
import { DataTableViewOptions } from '@/components/data-table/view-options'
import { Alert, AlertDescription } from '@/components/ui/alert'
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
import { Spinner } from '@/components/ui/spinner'
import {
  Table,
  TableBody,
  TableCell,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { responseErrorMessage } from '@/lib/http/schema'
import { InstallPlugin } from './install.plugin'

const features = sortedFeatures
const col = createColumnHelper<typeof features, PluginInfo>()
const columns = col.columns([
  col.accessor((r) => r.plugin.summary, {
    header: '插件',
    size: 192,
    enableHiding: false,
    id: 'summary',
    enableSorting: true,
  }),
  col.accessor((r) => r.plugin.name, {
    header: '标识',
    size: 140,
    id: 'name',
    enableSorting: true,
  }),
  col.accessor((r) => r.plugin.version, {
    header: '版本',
    size: 105,
    id: 'version',
    enableSorting: true,
  }),
  col.accessor((r) => r.plugin.author, {
    header: '作者',
    size: 112,
    id: 'author',
    enableSorting: true,
  }),
  col.accessor((r) => r.plugin.enable, {
    header: '状态',
    size: 88,
    id: 'enable',
    enableSorting: true,
    cell: ({ getValue }) => (
      <Badge
        variant="outline"
        className={
          getValue() === '1' ? 'status-positive' : 'text-muted-foreground'
        }
      >
        {getValue() === '1' ? '启用' : '停用'}
      </Badge>
    ),
  }),
  col.display(actionColumn),
])

export function Plugins() {
  const query = useQuery({
    queryKey: ['plugins', 'list'],
    queryFn: ({ signal }) => listPlugins(signal),
  })
  const table = useTable({
    initialState: { columnPinning: { start: [], end: ['actions'] } },
    features,
    columns,
    data: query.data ?? [],
    getRowId: (row) => row.plugin.name,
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
  const changed = useQuery({
    queryKey: ['plugins', 'changed'],
    queryFn: ({ signal }) => pluginsChanged(signal),
  })
  const client = useQueryClient()
  const toggle = useMutation({
    mutationFn: changeStatus,
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: ['plugins'] })
      toast.success('插件状态已更新')
    },
    meta: { notifyError: true },
  })
  const remove = useMutation({
    mutationFn: uninstall,
    onSuccess: (message) => {
      void client.invalidateQueries({ queryKey: ['plugins'] })
      toast.success(message)
    },
    meta: { notifyError: true },
  })
  const download = useMutation({
    mutationFn: downloadPlugin,
    onSuccess: (file, name) => {
      const link = document.createElement('a')
      link.href = URL.createObjectURL(file)
      link.download = `${name}.zip`
      link.click()
      setTimeout(() => URL.revokeObjectURL(link.href), 1000)
    },
    meta: { notifyError: true },
  })
  const busy = toggle.isPending || remove.isPending
  return (
    <>
      <header className="mb-5 flex flex-wrap items-center justify-between gap-2">
        <h1 className="page-title">插件管理</h1>
        <div className="flex items-center justify-end gap-1">
          <DataTableViewOptions table={table} />
          <InstallPlugin />
        </div>
      </header>
      {query.isSuccess && changed.isError ? (
        <Alert className="mb-4" variant="destructive">
          <AlertDescription className="flex flex-wrap items-center gap-2">
            无法读取插件变更状态
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={changed.isFetching}
              onClick={() => void changed.refetch()}
            >
              重试
            </Button>
          </AlertDescription>
        </Alert>
      ) : (
        changed.data && (
          <Alert className="mb-4" role="status">
            <AlertDescription>插件有变更，请重启后端服务。</AlertDescription>
          </Alert>
        )
      )}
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
                const { plugin } = entry.original
                const enabled = plugin.enable === '1'
                const action = enabled ? '停用' : '启用'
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
                              <DialogContent aria-describedby={undefined}>
                                <DialogHeader>
                                  <DialogTitle className="max-h-28 overflow-auto wrap-anywhere">
                                    {plugin.summary}
                                  </DialogTitle>
                                </DialogHeader>

                                <div className="dialog-body">
                                  <dl className="detail-list">
                                    <dt>标识</dt>
                                    <dd>{plugin.name}</dd>
                                    <dt>版本</dt>
                                    <dd>{plugin.version}</dd>
                                    <dt>作者</dt>
                                    <dd>{plugin.author || '—'}</dd>
                                    <dt>FBA 版本</dt>
                                    <dd>{plugin.fba_version || '—'}</dd>
                                    <dt>说明</dt>
                                    <dd>{plugin.description || '—'}</dd>
                                  </dl>
                                </div>
                              </DialogContent>
                            </Dialog>
                            <AlertDialog>
                              <AlertDialogTrigger asChild>
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="sm"
                                  disabled={busy}
                                >
                                  {action}
                                </Button>
                              </AlertDialogTrigger>
                              <AlertDialogContent>
                                <AlertDialogHeader>
                                  <AlertDialogTitle>{`${action}插件`}</AlertDialogTitle>
                                  <AlertDialogDescription>{`确定要${action}「${plugin.summary}」吗？`}</AlertDialogDescription>
                                </AlertDialogHeader>
                                <AlertDialogFooter>
                                  <AlertDialogCancel>取消</AlertDialogCancel>
                                  <AlertDialogAction
                                    variant={
                                      enabled ? 'destructive' : 'default'
                                    }
                                    onClick={() => toggle.mutate(plugin.name)}
                                  >
                                    {action}
                                  </AlertDialogAction>
                                </AlertDialogFooter>
                              </AlertDialogContent>
                            </AlertDialog>
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              disabled={busy || download.isPending}
                              onClick={() => download.mutate(plugin.name)}
                            >
                              下载
                            </Button>
                            <AlertDialog>
                              <AlertDialogTrigger asChild>
                                <Button
                                  type="button"
                                  variant="destructive-ghost"
                                  size="sm"
                                  disabled={busy}
                                >
                                  卸载
                                </Button>
                              </AlertDialogTrigger>
                              <AlertDialogContent>
                                <AlertDialogHeader>
                                  <AlertDialogTitle>卸载插件</AlertDialogTitle>
                                  <AlertDialogDescription>{`确定要卸载「${plugin.summary}」吗？`}</AlertDialogDescription>
                                </AlertDialogHeader>
                                <AlertDialogFooter>
                                  <AlertDialogCancel>取消</AlertDialogCancel>
                                  <AlertDialogAction
                                    variant="destructive"
                                    disabled={busy}
                                    onClick={() => remove.mutate(plugin.name)}
                                  >
                                    卸载
                                  </AlertDialogAction>
                                </AlertDialogFooter>
                              </AlertDialogContent>
                            </AlertDialog>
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
