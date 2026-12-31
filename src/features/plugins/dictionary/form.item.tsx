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
  createItem,
  type DictionaryItem,
  type ItemInput,
  updateItem,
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
import { NativeSelect } from '@/components/ui/native-select'
import { Textarea } from '@/components/ui/textarea'
import type { Id } from '@/lib/http/schema'
export function ItemEditor({ row, id }: { row?: DictionaryItem; id: Id }) {
  const [open, setOpen] = useState(false)
  const client = useQueryClient()
  const action = useMutation({
    mutationFn: (data: ItemInput) =>
      row ? updateItem(row.id, data) : createItem(data),
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: ['dict-items', id] })
      setOpen(false)
      toast.success(row ? '字典项已更新' : '字典项已创建')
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
            新增字典项
          </Button>
        )}
      </DialogTrigger>
      <DialogContent
        aria-describedby={undefined}
        showCloseButton={!action.isPending}
      >
        <DialogHeader>
          <DialogTitle>{row ? '编辑字典项' : '新增字典项'}</DialogTitle>
        </DialogHeader>

        <ItemForm row={row} action={action} id={id} />
      </DialogContent>
    </Dialog>
  )
}

function ItemForm({
  row,
  action,
  id,
}: {
  row?: DictionaryItem
  action: UseMutationResult<unknown, Error, ItemInput>
  id: Id
}) {
  const noteId = useId()
  const form = useForm({
    defaultValues: {
      label: row?.label ?? '',
      value: row?.value ?? '',
      color: row?.color ?? '',
      sort: String(row?.sort ?? 0),
      status: row?.status ?? 1,
      remark: row?.remark ?? '',
    },
    onSubmit: ({ value }) =>
      action.mutate({
        type_id: id,
        label: value.label.trim(),
        value: value.value.trim(),
        color: value.color.trim() || null,
        sort: Number(value.sort),
        status: value.status,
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
        <form.Field name="label">
          {(field) => (
            <Field>
              <FieldLabel htmlFor="dictionary-label">标签</FieldLabel>
              <Input
                id="dictionary-label"
                name="label"
                required
                value={field.state.value}
                onChange={(e) => field.handleChange(e.target.value)}
              />
            </Field>
          )}
        </form.Field>
        <form.Field name="value">
          {(field) => (
            <Field>
              <FieldLabel htmlFor="dictionary-value">值</FieldLabel>
              <Input
                id="dictionary-value"
                name="value"
                required
                value={field.state.value}
                onChange={(e) => field.handleChange(e.target.value)}
              />
            </Field>
          )}
        </form.Field>
        <form.Field name="color">
          {(field) => (
            <Field>
              <FieldLabel htmlFor="dictionary-color">颜色</FieldLabel>
              <Input
                id="dictionary-color"
                name="color"
                value={field.state.value}
                onChange={(e) => field.handleChange(e.target.value)}
              />
            </Field>
          )}
        </form.Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <form.Field name="sort">
            {(field) => (
              <Field>
                <FieldLabel htmlFor="dictionary-sort">排序</FieldLabel>
                <Input
                  id="dictionary-sort"
                  name="sort"
                  type="number"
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
                <FieldLabel htmlFor="dictionary-status">状态</FieldLabel>
                <NativeSelect
                  id="dictionary-status"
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
        </div>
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
