import { useForm } from '@tanstack/react-form'
import { type UseMutationResult, useMutation } from '@tanstack/react-query'
import { useState } from 'react'
import { toast } from 'sonner'
import { logout } from '@/api/auth/session'
import { changePassword } from '@/api/profile'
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

function PasswordForm({
  save,
}: {
  save: UseMutationResult<unknown, Error, Parameters<typeof changePassword>[0]>
}) {
  const form = useForm({
    defaultValues: { old_password: '', new_password: '', confirm_password: '' },
    onSubmit: ({ value }) => save.mutate(value),
  })
  return (
    <DialogContent
      aria-describedby={undefined}
      showCloseButton={!save.isPending}
    >
      <DialogHeader>
        <DialogTitle>修改密码</DialogTitle>
      </DialogHeader>

      <form
        className="dialog-form"
        onSubmit={(e) => {
          e.preventDefault()
          if (!save.isPending) void form.handleSubmit()
        }}
      >
        <div className="dialog-body">
          <form.Field name="old_password">
            {(field) => (
              <Field>
                <FieldLabel htmlFor={field.name}>当前密码</FieldLabel>
                <Input
                  id={field.name}
                  type="password"
                  required
                  autoComplete="current-password"
                  value={field.state.value}
                  onChange={(e) => field.handleChange(e.target.value)}
                />
              </Field>
            )}
          </form.Field>
          <form.Field name="new_password">
            {(field) => (
              <Field>
                <FieldLabel htmlFor={field.name}>新密码</FieldLabel>
                <Input
                  id={field.name}
                  type="password"
                  required
                  autoComplete="new-password"
                  value={field.state.value}
                  onChange={(e) => field.handleChange(e.target.value)}
                />
              </Field>
            )}
          </form.Field>
          <form.Field
            name="confirm_password"
            validators={{
              onSubmit: ({ value, fieldApi }) =>
                value !== fieldApi.form.getFieldValue('new_password')
                  ? '两次输入的新密码不一致'
                  : undefined,
            }}
          >
            {(field) => (
              <>
                <Field>
                  <FieldLabel htmlFor={field.name}>确认密码</FieldLabel>
                  <Input
                    id={field.name}
                    type="password"
                    required
                    autoComplete="new-password"
                    value={field.state.value}
                    onChange={(e) => field.handleChange(e.target.value)}
                  />
                </Field>
                {field.state.meta.errors[0] && (
                  <p role="alert" className="text-destructive">
                    {field.state.meta.errors[0]}
                  </p>
                )}
              </>
            )}
          </form.Field>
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
  )
}

export function PasswordDialog() {
  const [open, setOpen] = useState(false)
  const save = useMutation({
    mutationFn: changePassword,
    onSuccess: () => {
      setOpen(false)
      toast.success('密码已修改，请重新登录')
      void logout().catch(() => undefined)
    },
  })
  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (save.isPending) return
        if (next) save.reset()
        setOpen(next)
      }}
    >
      <DialogTrigger asChild>
        <Button type="button" variant="outline">
          修改密码
        </Button>
      </DialogTrigger>
      {open && <PasswordForm save={save} />}
    </Dialog>
  )
}
