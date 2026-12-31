import { createColumnHelper } from '@tanstack/react-table'
import type { User } from '@/api/system/user'
import { actionColumn, pagedOptions } from '@/components/data-table/options'
import { TextCell } from '@/components/data-table/text-cell'
import { timeColumn } from '@/components/data-table/time-column'
import { Badge } from '@/components/ui/badge'

export const features = pagedOptions.features
const col = createColumnHelper<typeof features, User>()
export const columns = col.columns([
  col.accessor('username', {
    header: '用户名',
    size: 118,
    maxSize: 320,
    enableHiding: false,
    enableSorting: true,
  }),
  col.accessor('nickname', { enableSorting: true, header: '昵称', size: 108 }),
  col.accessor((r) => r.dept?.name, {
    id: 'department',
    enableSorting: true,
    header: '部门',
    cell: ({ getValue }) => <TextCell value={getValue()} />,
    size: 100,
  }),
  col.accessor(
    (r) => r.roles.map((role) => role.name).join('、') || undefined,
    {
      id: 'roles',
      header: '角色',
      cell: ({ getValue }) => <TextCell value={getValue()} />,
      size: 104,
    },
  ),
  col.accessor('status', {
    enableSorting: true,
    header: '状态',
    size: 94,
    cell: (ctx) => (
      <Badge
        variant="outline"
        className={
          ctx.getValue() === 1 ? 'status-positive' : 'text-muted-foreground'
        }
      >
        {ctx.getValue() === 1 ? '启用' : '停用'}
      </Badge>
    ),
  }),
  col.accessor('email', { header: '邮箱', enableSorting: true, size: 204 }),
  col.accessor('phone', { header: '手机号', enableSorting: true, size: 142 }),
  col.accessor('last_login_time', {
    header: '最近登录',
    ...timeColumn,
    enableSorting: true,
    sortDescFirst: true,
  }),
  col.display(actionColumn),
])
