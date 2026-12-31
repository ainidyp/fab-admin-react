import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Trash2 } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'
import { accountKey } from '@/api/auth/identity'
import { logout } from '@/api/auth/session'
import { sessionsKey } from '@/api/logs/online'
import {
  deleteUser,
  resetPassword,
  togglePermission,
  type User,
  userListKey,
  usersKey,
} from '@/api/system/user'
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
  DialogClose,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { Field, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip'
import { usePermissions } from '@/hooks/use-session'
import { displayTime } from '@/utils/date-time'

function ResetPassword({ row }: { row: User }) {
  const [open, setOpen] = useState(false)
  const { user } = usePermissions()
  const self = row.id === user?.id
  const client = useQueryClient()
  const action = useMutation({
    mutationFn: (password: string) => resetPassword(row.id, password),
    onSuccess: () => {
      setOpen(false)
      toast.success(self ? '密码已重置，请重新登录' : '密码已重置')
      void client.invalidateQueries({ queryKey: sessionsKey })
      if (self) void logout().catch(() => undefined)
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
        <Button type="button" variant="ghost" size="sm">
          重置密码
        </Button>
      </DialogTrigger>
      <DialogContent
        aria-describedby={undefined}
        showCloseButton={!action.isPending}
      >
        <DialogHeader>
          <DialogTitle>{`重置密码 · ${row.username}`}</DialogTitle>
        </DialogHeader>

        <form
          className="dialog-form"
          onSubmit={(e) => {
            e.preventDefault()
            if (!action.isPending)
              action.mutate(
                String(new FormData(e.currentTarget).get('password')),
              )
          }}
        >
          <div className="dialog-body">
            <Field>
              <FieldLabel htmlFor="user-password">新密码</FieldLabel>
              <Input
                id="user-password"
                name="password"
                type="password"
                autoComplete="new-password"
                required
              />
            </Field>
            {action.error && (
              <p role="alert" className="text-destructive">
                {action.error.message}
              </p>
            )}
          </div>
          <DialogFooter>
            <DialogClose asChild>
              <Button
                type="button"
                variant="outline"
                disabled={action.isPending}
              >
                取消
              </Button>
            </DialogClose>
            <Button type="submit" disabled={action.isPending}>
              {action.isPending ? '提交中…' : self ? '重置并重新登录' : '保存'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

export function Details({ row, editable }: { row: User; editable: boolean }) {
  const { user } = usePermissions()
  const client = useQueryClient()
  const toggle = useMutation({
    mutationFn: (key: Parameters<typeof togglePermission>[1]) =>
      togglePermission(row.id, key),
    onSuccess: (_result, key) => {
      void client.invalidateQueries({ queryKey: userListKey })
      if (key === 'multi_login' || key === 'status')
        void client.invalidateQueries({ queryKey: sessionsKey })
      if (row.id === user?.id)
        void client.invalidateQueries({ queryKey: accountKey })
      toast.success('账户权限已更新')
    },
  })
  const flags = [
    ['status', '账户', row.status === 1],
    ['staff', '后台操作权限', row.is_staff],
    ['superuser', '超级管理员', row.is_superuser],
    ['multi_login', '多端登录', row.is_multi_login],
  ] as const
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button type="button" size="sm" variant="ghost">
          {editable ? '权限' : '详情'}
        </Button>
      </DialogTrigger>
      <DialogContent aria-describedby={undefined}>
        <DialogHeader>
          <DialogTitle>{`${row.username} · 账户信息`}</DialogTitle>
        </DialogHeader>

        <div className="dialog-body">
          <dl className="detail-list">
            <dt>昵称</dt>
            <dd>{row.nickname || '—'}</dd>
            <dt>部门</dt>
            <dd>{row.dept?.name || '—'}</dd>
            <dt>角色</dt>
            <dd>{row.roles.map((r) => r.name).join('、') || '—'}</dd>
            <dt>邮箱</dt>
            <dd>{row.email || '—'}</dd>
            <dt>手机号</dt>
            <dd>{row.phone || '—'}</dd>
            <dt>加入时间</dt>
            <dd>{displayTime(row.join_time)}</dd>
            <dt>最近登录</dt>
            <dd>{displayTime(row.last_login_time)}</dd>
          </dl>
          {flags.map(([key, label, active]) => (
            <div key={key} className="flex items-center justify-between gap-3">
              <span className="flex items-center gap-2">
                {label}
                <Badge
                  variant="outline"
                  className={
                    active ? 'status-positive' : 'text-muted-foreground'
                  }
                >
                  {active ? '启用' : '停用'}
                </Badge>
              </span>
              {editable && (row.id !== user?.id || key === 'multi_login') && (
                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <Button
                      type="button"
                      size="sm"
                      variant={active ? 'destructive-ghost' : 'ghost'}
                      disabled={toggle.isPending}
                    >
                      {active ? '停用' : '启用'}
                    </Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>{`${active ? '停用' : '启用'}${label}`}</AlertDialogTitle>
                      <AlertDialogDescription>{`确定要${active ? '停用' : '启用'}「${row.username}」的${label}吗？`}</AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>取消</AlertDialogCancel>
                      <AlertDialogAction
                        variant={active ? 'destructive' : 'default'}
                        onClick={() => toggle.mutate(key)}
                      >
                        {active ? '停用' : '启用'}
                      </AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              )}
            </div>
          ))}
          {toggle.error && (
            <p role="alert" className="text-destructive">
              {toggle.error.message}
            </p>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}

export function AccountActions({ row }: { row: User }) {
  const { admin, can, user } = usePermissions()
  const self = user?.id === row.id
  const canDelete = can('sys:user:del')
  const client = useQueryClient()
  const remove = useMutation({
    mutationFn: () => deleteUser(row.id),
    onSuccess: () => {
      toast.success('用户已删除')
      void client.invalidateQueries({ queryKey: usersKey })
      void client.invalidateQueries({ queryKey: sessionsKey })
    },
    meta: { notifyError: true },
  })
  return (
    <>
      {admin && <ResetPassword row={row} />}
      {canDelete && (
        <AlertDialog>
          <Tooltip>
            <TooltipTrigger asChild>
              <span className="inline-flex">
                <AlertDialogTrigger asChild>
                  <Button
                    type="button"
                    size="icon-sm"
                    variant="destructive-ghost"
                    aria-label="删除"
                    disabled={self || remove.isPending}
                    aria-description={self ? '不能删除当前登录账号' : undefined}
                  >
                    <Trash2 />
                  </Button>
                </AlertDialogTrigger>
              </span>
            </TooltipTrigger>
            <TooltipContent>
              {self ? '不能删除当前登录账号' : '删除'}
            </TooltipContent>
          </Tooltip>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>删除用户</AlertDialogTitle>
              <AlertDialogDescription>{`确定要删除用户「${row.username}」吗？`}</AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>取消</AlertDialogCancel>
              <AlertDialogAction
                variant="destructive"
                disabled={self || remove.isPending}
                onClick={() => remove.mutate()}
              >
                删除
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      )}
    </>
  )
}
