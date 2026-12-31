import { useForm } from '@tanstack/react-form'
import {
  type UseMutationResult,
  useMutation,
  useQueryClient,
} from '@tanstack/react-query'
import { Plus } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'
import { accessKey, accountKey } from '@/api/auth/identity'
import {
  createRole,
  type Role,
  type RoleInput,
  roleListKey,
  roleOptions,
  rolesKey,
  updateRole,
} from '@/api/system/role'
import { userListKey } from '@/api/system/user'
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
import { Field, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { NativeSelect } from '@/components/ui/native-select'
import { Textarea } from '@/components/ui/textarea'

export function RoleEditor({ row }: { row?: Role }) {
  const [open, setOpen] = useState(false)
  const client = useQueryClient()
  const action = useMutation({
    mutationFn: (data: RoleInput) =>
      row ? updateRole(row.id, data) : createRole(data),
    onSuccess: (_result, values) => {
      if (!row) {
        void client.invalidateQueries({ queryKey: rolesKey })
      } else {
        void client.invalidateQueries({ queryKey: roleListKey })
        if (values.name !== row.name) {
          void client.invalidateQueries({ queryKey: roleOptions.queryKey })
          void client.invalidateQueries({ queryKey: userListKey })
          void client.invalidateQueries({ queryKey: accountKey })
        }
        if (values.status !== row.status)
          void client.invalidateQueries({ queryKey: accessKey })
      }
      setOpen(false)
      toast.success(row ? '角色已更新' : '角色已创建')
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
        {row ? (
          <Button type="button" size="sm" variant="ghost">
            编辑
          </Button>
        ) : (
          <Button type="button">
            <Plus />
            新增角色
          </Button>
        )}
      </DialogTrigger>
      <DialogContent
        aria-describedby={undefined}
        showCloseButton={!action.isPending}
      >
        <DialogHeader>
          <DialogTitle>{row ? '编辑角色' : '新增角色'}</DialogTitle>
        </DialogHeader>
        <RoleForm row={row} action={action} />
      </DialogContent>
    </Dialog>
  )
}

function RoleForm({
  row,
  action,
}: {
  row?: Role
  action: UseMutationResult<unknown, Error, RoleInput>
}) {
  const form = useForm({
    defaultValues: {
      name: row?.name ?? '',
      status: row?.status ?? 1,
      is_filter_scopes: row?.is_filter_scopes ?? true,
      remark: row?.remark ?? '',
    },
    onSubmit: ({ value }) =>
      action.mutate({
        ...value,
        name: value.name.trim(),
        remark: value.remark.trim() || null,
      }),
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
        <form.Field name="name">
          {(field) => (
            <Field>
              <FieldLabel htmlFor="role-name">角色名称</FieldLabel>
              <Input
                id="role-name"
                name="name"
                value={field.state.value}
                onChange={(e) => field.handleChange(e.target.value)}
                required
              />
            </Field>
          )}
        </form.Field>
        <form.Field name="status">
          {(field) => (
            <Field>
              <FieldLabel htmlFor="role-status">状态</FieldLabel>
              <NativeSelect
                id="role-status"
                name="status"
                value={field.state.value}
                onChange={(e) => field.handleChange(Number(e.target.value))}
              >
                <option value="1">启用</option>
                <option value="0">停用</option>
              </NativeSelect>
            </Field>
          )}
        </form.Field>
        <form.Field name="is_filter_scopes">
          {(field) => (
            <FieldLabel htmlFor="filter-scopes">
              <Checkbox
                id="filter-scopes"
                name="is_filter_scopes"
                checked={field.state.value}
                onCheckedChange={(checked) =>
                  field.handleChange(checked === true)
                }
              />
              启用数据范围过滤
            </FieldLabel>
          )}
        </form.Field>
        <form.Field name="remark">
          {(field) => (
            <Field>
              <FieldLabel htmlFor="role-note">备注</FieldLabel>
              <Textarea
                id="role-note"
                rows={2}
                name="remark"
                value={field.state.value}
                onChange={(e) => field.handleChange(e.target.value)}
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
