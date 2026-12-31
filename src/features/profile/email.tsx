import { useForm } from '@tanstack/react-form'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { toast } from 'sonner'
import { z } from 'zod/mini'
import { accountKey } from '@/api/auth/identity'
import { sendCaptcha, updateEmail } from '@/api/profile'
import { userListKey } from '@/api/system/user'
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
export function EditEmail() {
  const [open, setOpen] = useState(false)
  const client = useQueryClient()
  const send = useMutation({
    mutationFn: sendCaptcha,
    onSuccess: () => {
      toast.success('验证码已发送')
    },
  })
  const save = useMutation({
    mutationFn: ({ email, captcha }: { email: string; captcha: string }) =>
      updateEmail(email, captcha.trim()),
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: accountKey })
      void client.invalidateQueries({ queryKey: userListKey })
      setOpen(false)
      toast.success('邮箱已更新')
    },
  })
  const form = useForm({
    defaultValues: { email: '', captcha: '' },
    onSubmit: ({ value }) => save.mutate(value),
  })
  const error = save.error ?? send.error
  return (
    <Dialog
      open={open}
      onOpenChange={(v) => {
        if (save.isPending) return
        save.reset()
        send.reset()
        form.reset()
        setOpen(v)
      }}
    >
      <DialogTrigger asChild>
        <Button type="button" variant="outline">
          修改邮箱
        </Button>
      </DialogTrigger>
      <DialogContent
        aria-describedby={undefined}
        showCloseButton={!save.isPending}
      >
        <DialogHeader>
          <DialogTitle>修改邮箱</DialogTitle>
        </DialogHeader>

        <form
          className="dialog-form"
          onSubmit={(e) => {
            e.preventDefault()
            if (!send.isPending && !save.isPending) void form.handleSubmit()
          }}
        >
          <div className="dialog-body">
            <form.Field
              name="email"
              validators={{
                onChange: z.email({
                  pattern: z.regexes.html5Email,
                  error: '请输入有效的邮箱地址',
                }),
              }}
            >
              {(field) => (
                <Field data-invalid={!field.state.meta.isValid}>
                  <FieldLabel htmlFor="profile-email">新邮箱</FieldLabel>
                  <Input
                    id="profile-email"
                    name={field.name}
                    type="email"
                    value={field.state.value}
                    required
                    onChange={(e) => field.handleChange(e.target.value)}
                    onBlur={field.handleBlur}
                  />
                  {field.state.meta.isBlurred && field.state.meta.errors[0] && (
                    <p role="alert" className="text-destructive">
                      {field.state.meta.errors[0].message}
                    </p>
                  )}
                </Field>
              )}
            </form.Field>
            <div className="flex items-end gap-2">
              <form.Field name="captcha">
                {(field) => (
                  <Field>
                    <FieldLabel htmlFor="profile-captcha">验证码</FieldLabel>
                    <Input
                      id="profile-captcha"
                      autoComplete="one-time-code"
                      name={field.name}
                      required
                      value={field.state.value}
                      onChange={(e) => field.handleChange(e.target.value)}
                    />
                  </Field>
                )}
              </form.Field>
              <form.Subscribe
                selector={(state) => state.values.email && state.isValid}
              >
                {(valid) => (
                  <Button
                    type="button"
                    variant="outline"
                    disabled={!valid || save.isPending || send.isPending}
                    onClick={() => {
                      save.reset()
                      send.mutate(form.getFieldValue('email'))
                    }}
                  >
                    发送验证码
                  </Button>
                )}
              </form.Subscribe>
            </div>
            {error && (
              <p role="alert" className="text-destructive">
                {error.message}
              </p>
            )}
          </div>
          <DialogFooter>
            <DialogClose asChild>
              <Button type="button" variant="outline" disabled={save.isPending}>
                取消
              </Button>
            </DialogClose>
            <Button type="submit" disabled={save.isPending || send.isPending}>
              {save.isPending ? '提交中…' : '保存'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
