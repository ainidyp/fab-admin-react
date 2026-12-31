import { useForm } from '@tanstack/react-form'
import {
  type UseMutationResult,
  useMutation,
  useQueryClient,
} from '@tanstack/react-query'
import { useState } from 'react'
import { toast } from 'sonner'
import { accountKey } from '@/api/auth/identity'
import { updateAvatar, updateNickname } from '@/api/profile'
import { userListKey } from '@/api/system/user'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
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
import { usePermissions } from '@/hooks/use-session'
import { displayTime } from '@/utils/date-time'
import { Bindings } from './bindings'
import { EditEmail } from './email'
import { PasswordDialog } from './password'

function Nickname({ name }: { name: string }) {
  const [open, setOpen] = useState(false)
  const client = useQueryClient()
  const action = useMutation({
    mutationFn: updateNickname,
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: accountKey })
      void client.invalidateQueries({ queryKey: userListKey })
      setOpen(false)
      toast.success('昵称已更新')
    },
  })
  return (
    <Dialog
      open={open}
      onOpenChange={(v) => {
        if (action.isPending) return
        action.reset()
        setOpen(v)
      }}
    >
      <DialogTrigger asChild>
        <Button type="button" variant="outline">
          修改昵称
        </Button>
      </DialogTrigger>
      <DialogContent
        aria-describedby={undefined}
        showCloseButton={!action.isPending}
      >
        <DialogHeader>
          <DialogTitle>修改昵称</DialogTitle>
        </DialogHeader>

        <NicknameForm name={name} action={action} />
      </DialogContent>
    </Dialog>
  )
}

function NicknameForm({
  name,
  action,
}: {
  name: string
  action: UseMutationResult<unknown, Error, string>
}) {
  const form = useForm({
    defaultValues: { nickname: name },
    onSubmit: ({ value }) => action.mutate(value.nickname.trim()),
  })
  return (
    <form
      className="dialog-form"
      onSubmit={(e) => {
        e.preventDefault()
        if (!action.isPending) void form.handleSubmit()
      }}
    >
      <div className="dialog-body">
        <form.Field name="nickname">
          {(field) => (
            <Field>
              <FieldLabel htmlFor="profile-nickname">昵称</FieldLabel>
              <Input
                id="profile-nickname"
                name="nickname"
                value={field.state.value}
                onChange={(event) => field.handleChange(event.target.value)}
                required
              />
            </Field>
          )}
        </form.Field>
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
        <Button type="submit" disabled={action.isPending}>
          {action.isPending ? '提交中…' : '保存'}
        </Button>
      </DialogFooter>
    </form>
  )
}

function EditAvatar() {
  const [open, setOpen] = useState(false)
  const client = useQueryClient()
  const save = useMutation({
    mutationFn: updateAvatar,
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: accountKey })
      void client.invalidateQueries({ queryKey: userListKey })
      setOpen(false)
      toast.success('头像已更新')
    },
  })
  return (
    <Dialog
      open={open}
      onOpenChange={(v) => {
        if (save.isPending) return
        save.reset()
        setOpen(v)
      }}
    >
      <DialogTrigger asChild>
        <Button type="button" variant="outline">
          更换头像
        </Button>
      </DialogTrigger>
      <DialogContent
        aria-describedby={undefined}
        showCloseButton={!save.isPending}
      >
        <DialogHeader>
          <DialogTitle>更换头像</DialogTitle>
        </DialogHeader>

        <form
          className="dialog-form"
          onSubmit={(e) => {
            e.preventDefault()
            if (!save.isPending) save.mutate(new FormData(e.currentTarget))
          }}
        >
          <div className="dialog-body">
            <Field>
              <FieldLabel htmlFor="profile-file">头像图片</FieldLabel>
              <Input
                id="profile-file"
                type="file"
                name="file"
                required
                accept="image/*"
              />
            </Field>
            {save.error && (
              <p role="alert" className="text-destructive">
                {save.error.message}
              </p>
            )}
          </div>
          <DialogFooter>
            <DialogClose asChild>
              <Button type="button" variant="outline" disabled={save.isPending}>
                取消
              </Button>
            </DialogClose>
            <Button type="submit" disabled={save.isPending}>
              {save.isPending ? '提交中…' : '保存'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

export function Profile() {
  const { can, user } = usePermissions()
  if (!user) return null
  return (
    <div className="max-w-5xl space-y-5">
      <h1 className="mb-5 page-title">个人资料</h1>
      <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,3fr)_minmax(16rem,2fr)]">
        <Card>
          <CardContent>
            <div className="mb-4 flex flex-wrap items-center gap-3">
              <Avatar className="size-14">
                <AvatarImage src={user.avatar ?? undefined} alt="" />
                <AvatarFallback className="text-lg">
                  {(user.nickname || user.username).slice(0, 1)}
                </AvatarFallback>
              </Avatar>
              <span className="mr-auto min-w-0 text-lg font-semibold wrap-anywhere">
                {user.nickname}
              </span>
              <div className="flex flex-wrap gap-2">
                <Nickname name={user.nickname} />
                {can('sys:file:upload') && <EditAvatar />}
              </div>
            </div>
            <dl className="detail-list">
              <dt>用户名</dt>
              <dd>{user.username || '—'}</dd>
              <dt>部门</dt>
              <dd>{user.dept || '—'}</dd>
              <dt>角色</dt>
              <dd>{user.roles.join('、') || '—'}</dd>
              <dt>邮箱</dt>
              <dd>{user.email || '—'}</dd>
              <dt>手机号</dt>
              <dd>{user.phone || '—'}</dd>
              <dt>加入时间</dt>
              <dd>{displayTime(user.join_time)}</dd>
              <dt>最近登录</dt>
              <dd>{displayTime(user.last_login_time)}</dd>
            </dl>
            <div className="mt-4 flex flex-wrap gap-2">
              <EditEmail />
              <PasswordDialog />
            </div>
          </CardContent>
        </Card>
        <Bindings />
      </div>
    </div>
  )
}
