import { useForm } from '@tanstack/react-form'
import {
  type UseMutationResult,
  useMutation,
  useQueryClient,
} from '@tanstack/react-query'
import { Plus } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'
import {
  createScope,
  type Scope,
  type ScopeInput,
  scopesKey,
  updateScope,
} from '@/api/system/data-scope'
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
import { NativeSelect } from '@/components/ui/native-select'
export function ScopeEditor({ row }: { row?: Scope }) {
  const [open, setOpen] = useState(false)
  const client = useQueryClient()
  const action = useMutation({
    mutationFn: (data: ScopeInput) =>
      row ? updateScope(row.id, data) : createScope(data),
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: scopesKey })
      toast.success(row ? '范围已更新' : '范围已创建')
      setOpen(false)
    },
  })
  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (action.isPending) return
        action.reset()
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
            新增范围
          </Button>
        )}
      </DialogTrigger>
      <DialogContent
        aria-describedby={undefined}
        showCloseButton={!action.isPending}
      >
        <DialogHeader>
          <DialogTitle>{row ? '编辑范围' : '新增范围'}</DialogTitle>
        </DialogHeader>

        <ScopeForm row={row} action={action} />
      </DialogContent>
    </Dialog>
  )
}

function ScopeForm({
  row,
  action,
}: {
  row?: Scope
  action: UseMutationResult<unknown, Error, ScopeInput>
}) {
  const form = useForm({
    defaultValues: { name: row?.name ?? '', status: row?.status ?? 1 },
    onSubmit: ({ value }) =>
      action.mutate({ ...value, name: value.name.trim() }),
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
              <FieldLabel htmlFor="data-scope-name">范围名称</FieldLabel>
              <Input
                id="data-scope-name"
                name="name"
                required
                value={field.state.value}
                onChange={(e) => field.handleChange(e.target.value)}
              />
            </Field>
          )}
        </form.Field>
        <form.Field name="status">
          {(field) => (
            <Field>
              <FieldLabel htmlFor="data-scope-status">状态</FieldLabel>
              <NativeSelect
                id="data-scope-status"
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
