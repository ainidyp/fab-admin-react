import {
  type UseMutationResult,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query'
import {
  columnFilteringFeature,
  createColumnHelper,
  createExpandedRowModel,
  createFilteredRowModel,
  filterFn_includesString,
  rowExpandingFeature,
  rowSelectionFeature,
  tableFeatures,
  tableOptions,
  useTable,
} from '@tanstack/react-table'
import { ChevronRight } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'
import { accessKey } from '@/api/auth/identity'
import { type MenuItem, systemMenus } from '@/api/system/menu'
import {
  assignMenus,
  getRoleMenuIds,
  type Role,
  rolesKey,
} from '@/api/system/role'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Spinner } from '@/components/ui/spinner'
import { type Id, responseErrorMessage } from '@/lib/http/schema'
import { resolveMenuTitle } from '@/navigation/menu'

function MenuChoices({
  role,
  action,
}: {
  role: Role
  action: UseMutationResult<unknown, Error, Id[]>
}) {
  const all = useQuery(systemMenus())
  const selected = useQuery({
    queryKey: [...rolesKey, role.id, 'menus'],
    gcTime: 0,
    queryFn: ({ signal }) => getRoleMenuIds(role.id, signal),
  })
  if (!all.isSuccess || !selected.isSuccess) {
    const query = !all.isSuccess ? all : selected
    return (
      <DialogContent aria-describedby={undefined}>
        <DialogHeader>
          <DialogTitle>菜单授权</DialogTitle>
        </DialogHeader>

        <div className="dialog-body">
          {query.error ? (
            <div
              role="alert"
              className="flex flex-wrap items-center gap-2 text-destructive"
            >
              {responseErrorMessage(query.error)}
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => void query.refetch()}
              >
                重试
              </Button>
            </div>
          ) : (
            <Spinner className="mx-auto my-4" />
          )}
        </div>
      </DialogContent>
    )
  }
  return (
    <MenuTree
      role={role}
      action={action}
      items={all.data}
      assigned={selected.data}
    />
  )
}
const features = tableFeatures({
  rowExpandingFeature,
  rowSelectionFeature,
  columnFilteringFeature,
  expandedRowModel: createExpandedRowModel(),
  filteredRowModel: createFilteredRowModel(),
  filterFns: { includesString: filterFn_includesString },
})
const col = createColumnHelper<typeof features, MenuItem>()
const columns = col.columns([
  col.accessor(
    (node) => `${resolveMenuTitle(node.title, node.path)} ${node.perms ?? ''}`,
    { id: 'menu', filterFn: 'includesString' },
  ),
])
const treeOptions = tableOptions<typeof features, MenuItem>({
  features,
  columns,
  getRowId: (node) => String(node.id),
  getSubRows: (node) => node.children ?? undefined,
  filterFromLeafRows: true,
  autoResetExpanded: false,
})
function MenuTree({
  role,
  action,
  items,
  assigned,
}: {
  role: Role
  action: UseMutationResult<unknown, Error, Id[]>
  items: MenuItem[]
  assigned: Id[]
}) {
  const table = useTable({
    ...treeOptions,
    data: items,
    initialState: {
      expanded: true,
      rowSelection: Object.fromEntries(assigned.map((id) => [id, true])),
    },
  })
  const core = table.getCoreRowModel()
  const rows = table.getRowModel().rows
  const menu = table.getColumn('menu')
  return (
    <DialogContent
      aria-describedby={undefined}
      className="sm:max-w-2xl"
      showCloseButton={!action.isPending}
    >
      <DialogHeader>
        <DialogTitle>{`${role.name} · 菜单授权`}</DialogTitle>
      </DialogHeader>

      <div className="flex min-h-0 flex-col gap-4">
        <Input
          type="search"
          aria-label="搜索菜单"
          placeholder="搜索菜单或权限码"
          value={String(menu?.getFilterValue() ?? '')}
          onChange={(event) => {
            menu?.setFilterValue(event.target.value)
            table.resetExpanded()
          }}
        />
        <div className="min-h-0 overflow-y-auto">
          <div className="space-y-1">
            {!rows.length && <p>暂无匹配菜单</p>}
            {rows.map((row) => {
              const node = row.original
              const label = resolveMenuTitle(node.title, node.path)
              return (
                <div
                  key={row.id}
                  className="flex items-center gap-2 rounded-md py-1 hover:bg-muted"
                  style={{ paddingInlineStart: row.depth * 20 }}
                >
                  {row.getCanExpand() ? (
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-xs"
                      aria-label={
                        (row.getIsExpanded() ? '收起' : '展开') + label
                      }
                      aria-expanded={row.getIsExpanded()}
                      onClick={row.getToggleExpandedHandler()}
                    >
                      <ChevronRight
                        className={
                          row.getIsExpanded() ? 'rotate-90' : undefined
                        }
                      />
                    </Button>
                  ) : (
                    <span className="size-6" />
                  )}
                  <label
                    htmlFor={`grant-${row.id}`}
                    className="flex flex-1 items-center gap-2 wrap-anywhere"
                    title={node.perms ?? undefined}
                  >
                    <Checkbox
                      id={`grant-${row.id}`}
                      aria-label={label}
                      checked={row.getIsSelected()}
                      onCheckedChange={(checked) => {
                        const target = core.rowsById[row.id]
                        // 授权按完整树联动，不受当前搜索和折叠影响。
                        table.setRowSelection((state) => {
                          const next = { ...state }
                          if (checked) {
                            for (const parent of target.getParentRows())
                              next[parent.id] = true
                            next[target.id] = true
                          } else {
                            delete next[target.id]
                            for (const child of target.getLeafRows())
                              delete next[child.id]
                          }
                          return next
                        })
                      }}
                    />
                    {label}
                  </label>
                </div>
              )
            })}
          </div>
          {action.error && (
            <p role="alert" className="text-destructive">
              {action.error.message}
            </p>
          )}
        </div>
        <DialogFooter>
          <DialogClose asChild>
            <Button type="button" variant="outline" disabled={action.isPending}>
              取消
            </Button>
          </DialogClose>
          <Button
            type="button"
            disabled={action.isPending || !items.length}
            onClick={() =>
              action.mutate([
                ...core.flatRows
                  .filter((row) => row.getIsSelected())
                  .map((row) => row.original.id),
                ...assigned.filter(
                  (id) => !Object.hasOwn(core.rowsById, String(id)),
                ),
              ])
            }
          >
            {action.isPending ? '提交中…' : '保存'}
          </Button>
        </DialogFooter>
      </div>
    </DialogContent>
  )
}

export function MenuGrants({ role }: { role: Role }) {
  const [open, setOpen] = useState(false)
  const client = useQueryClient()
  const action = useMutation({
    mutationFn: (ids: Id[]) => assignMenus(role.id, ids),
    onSuccess: () => {
      setOpen(false)
      void client.invalidateQueries({ queryKey: accessKey })
      toast.success('菜单授权已更新')
    },
  })
  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (action.isPending) return
        if (next) action.reset()
        setOpen(next)
      }}
    >
      <DialogTrigger asChild>
        <Button type="button" size="sm" variant="ghost">
          菜单授权
        </Button>
      </DialogTrigger>
      {open && <MenuChoices role={role} action={action} />}
    </Dialog>
  )
}
