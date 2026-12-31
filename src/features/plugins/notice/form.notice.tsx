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
  createNotice,
  type Notice,
  type NoticeInput,
  updateNotice,
} from '@/api/plugins/notice'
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
export function NoticeEditor({ row }: { row?: Notice }) {
  const [open, setOpen] = useState(false)
  const client = useQueryClient()
  const action = useMutation({
    mutationFn: (data: NoticeInput) =>
      row ? updateNotice(row.id, data) : createNotice(data),
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: ['notices'] })
      setOpen(false)
      toast.success(row ? '通知公告已更新' : '通知公告已创建')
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
            新增通知公告
          </Button>
        )}
      </DialogTrigger>
      <DialogContent
        aria-describedby={undefined}
        className="sm:max-w-2xl"
        showCloseButton={!action.isPending}
      >
        <DialogHeader>
          <DialogTitle>{row ? '编辑通知公告' : '新增通知公告'}</DialogTitle>
        </DialogHeader>

        <NoticeForm row={row} action={action} />
      </DialogContent>
    </Dialog>
  )
}

function NoticeForm({
  row,
  action,
}: {
  row?: Notice
  action: UseMutationResult<unknown, Error, NoticeInput>
}) {
  const contentId = useId()
  const form = useForm({
    defaultValues: {
      title: row?.title ?? '',
      type: row?.type ?? 0,
      status: row?.status ?? 1,
      content: row?.content ?? '',
    },
    onSubmit: ({ value }) =>
      action.mutate({ ...value, title: value.title.trim() }),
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
        <form.Field name="title">
          {(field) => (
            <Field>
              <FieldLabel htmlFor="notice-title">标题</FieldLabel>
              <Input
                id="notice-title"
                name="title"
                required
                value={field.state.value}
                onChange={(e) => field.handleChange(e.target.value)}
              />
            </Field>
          )}
        </form.Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <form.Field name="type">
            {(field) => (
              <Field>
                <FieldLabel htmlFor="notice-type">类型</FieldLabel>
                <NativeSelect
                  id="notice-type"
                  name="type"
                  value={field.state.value}
                  onChange={(e) => field.handleChange(Number(e.target.value))}
                >
                  <option value="0">通知</option>
                  <option value="1">公告</option>
                </NativeSelect>
              </Field>
            )}
          </form.Field>
          <form.Field name="status">
            {(field) => (
              <Field>
                <FieldLabel htmlFor="notice-status">状态</FieldLabel>
                <NativeSelect
                  id="notice-status"
                  name="status"
                  value={field.state.value}
                  onChange={(e) => field.handleChange(Number(e.target.value))}
                >
                  <option value="1">显示</option>
                  <option value="0">隐藏</option>
                </NativeSelect>
              </Field>
            )}
          </form.Field>
        </div>
        <form.Field name="content">
          {(field) => (
            <Field>
              <FieldLabel htmlFor={contentId}>内容</FieldLabel>
              <Textarea
                id={contentId}
                name="content"
                rows={9}
                required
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
