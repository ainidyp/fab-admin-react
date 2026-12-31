import { useForm } from '@tanstack/react-form'
import {
  type UseMutationResult,
  useMutation,
  useQueryClient,
} from '@tanstack/react-query'
import { Plus } from 'lucide-react'
import { useId, useState } from 'react'
import { toast } from 'sonner'
import {
  createType,
  type DictionaryType,
  type TypeInput,
  updateType,
} from '@/api/plugins/dictionary'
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
import { Textarea } from '@/components/ui/textarea'
export function TypeEditor({ row }: { row?: DictionaryType }) {
  const [open, setOpen] = useState(false)
  const client = useQueryClient()
  const action = useMutation({
    mutationFn: (data: TypeInput) =>
      row ? updateType(row.id, data) : createType(data),
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: ['dict-types', 'list'] })
      if (row)
        void client.invalidateQueries({ queryKey: ['dict-types', row.id] })
      setOpen(false)
      toast.success(row ? '字典已更新' : '字典已创建')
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
            新增字典
          </Button>
        )}
      </DialogTrigger>
      <DialogContent
        aria-describedby={undefined}
        showCloseButton={!action.isPending}
      >
        <DialogHeader>
          <DialogTitle>{row ? '编辑字典' : '新增字典'}</DialogTitle>
        </DialogHeader>

        <TypeForm row={row} action={action} />
      </DialogContent>
    </Dialog>
  )
}

function TypeForm({
  row,
  action,
}: {
  row?: DictionaryType
  action: UseMutationResult<unknown, Error, TypeInput>
}) {
  const noteId = useId()
  const form = useForm({
    defaultValues: {
      name: row?.name ?? '',
      code: row?.code ?? '',
      remark: row?.remark ?? '',
    },
    onSubmit: ({ value }) =>
      action.mutate({
        name: value.name.trim(),
        code: value.code.trim(),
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
              <FieldLabel htmlFor="dictionary-name">字典名称</FieldLabel>
              <Input
                id="dictionary-name"
                name="name"
                required
                value={field.state.value}
                onChange={(e) => field.handleChange(e.target.value)}
              />
            </Field>
          )}
        </form.Field>
        <form.Field name="code">
          {(field) => (
            <Field>
              <FieldLabel htmlFor="dictionary-code">字典编码</FieldLabel>
              <Input
                id="dictionary-code"
                name="code"
                required
                value={field.state.value}
                onChange={(e) => field.handleChange(e.target.value)}
              />
            </Field>
          )}
        </form.Field>
        <form.Field name="remark">
          {(field) => (
            <Field>
              <FieldLabel htmlFor={noteId}>备注</FieldLabel>
              <Textarea
                id={noteId}
                name="remark"
                rows={2}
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
