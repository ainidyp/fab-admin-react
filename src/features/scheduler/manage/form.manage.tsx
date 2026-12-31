import { Autocomplete } from '@base-ui/react/autocomplete'
import { useForm, useStore } from '@tanstack/react-form'
import {
  type UseMutationResult,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query'
import { Plus } from 'lucide-react'
import { lazy, Suspense, useState } from 'react'
import { toast } from 'sonner'
import {
  createSchedule,
  registeredTasks,
  type Schedule,
  type ScheduleInput,
  scheduleListKey,
  schedulesKey,
  updateSchedule,
} from '@/api/scheduler/manage'
import { preserveDialogOnEscape } from '@/components/combobox-dialog'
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
import { Field, FieldGroup, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { NativeSelect } from '@/components/ui/native-select'
import { Spinner } from '@/components/ui/spinner'
import { Textarea } from '@/components/ui/textarea'
import { responseErrorMessage } from '@/lib/http/schema'
import {
  scheduleFormValues,
  scheduleInput,
  taskArguments,
  units,
} from './schema.manage'

const JsonEditor = lazy(() => import('./json-editor'))
function ScheduleForm({
  row,
  save,
}: {
  row?: Schedule
  save: UseMutationResult<unknown, Error, ScheduleInput>
}) {
  const choices = useQuery({
    queryKey: ['registered-tasks'],
    queryFn: ({ signal }) => registeredTasks(signal),
  })
  const form = useForm({
    defaultValues: scheduleFormValues(row),

    onSubmit: ({ value }) => save.mutate(scheduleInput(value)),
  })
  const type = useStore(form.store, (s) => s.values.type)
  const expiry = useStore(form.store, (s) => s.values.expiry)
  return (
    <DialogContent
      onEscapeKeyDown={preserveDialogOnEscape}
      aria-describedby={undefined}
      className="sm:max-w-2xl"
      showCloseButton={!save.isPending}
    >
      <DialogHeader>
        <DialogTitle>{row ? '编辑任务' : '新增任务'}</DialogTitle>
      </DialogHeader>

      <form
        className="dialog-form"
        onSubmit={(e) => {
          e.preventDefault()
          if (!save.isPending) void form.handleSubmit()
        }}
      >
        <div className="dialog-body">
          <form.Field name="name">
            {(field) => (
              <Field>
                <FieldLabel htmlFor={field.name}>名称</FieldLabel>
                <Input
                  id={field.name}
                  name={field.name}
                  required
                  value={field.state.value}
                  onChange={(e) => field.handleChange(e.target.value)}
                />
              </Field>
            )}
          </form.Field>
          <form.Field name="task">
            {(field) => (
              <Field>
                <FieldLabel htmlFor={field.name}>任务</FieldLabel>
                <Autocomplete.Root
                  items={choices.data ?? []}
                  itemToStringValue={(item) => item.task}
                  value={field.state.value}
                  onValueChange={(value) => field.handleChange(value)}
                  filter={({ task, name }, q) =>
                    `${task} ${name}`.toLowerCase().includes(q.toLowerCase())
                  }
                >
                  <Autocomplete.Input
                    id={field.name}
                    name={field.name}
                    required
                    render={<Input />}
                  />
                  <Autocomplete.Portal>
                    <Autocomplete.Positioner
                      sideOffset={4}
                      className="z-50 w-(--anchor-width)"
                    >
                      <Autocomplete.Popup className="pointer-events-auto max-h-[min(16rem,var(--available-height))] overflow-auto rounded-md border bg-popover p-1 text-popover-foreground shadow-md data-empty:hidden">
                        <Autocomplete.List>
                          {(item: { task: string; name: string }) => (
                            <Autocomplete.Item
                              key={item.task}
                              value={item}
                              className="flex cursor-default flex-wrap items-center justify-between gap-1 rounded-sm px-2 py-1.5 text-sm wrap-anywhere data-highlighted:bg-accent"
                            >
                              <span>{item.task}</span>
                              <span className="text-xs text-muted-foreground">
                                {item.name}
                              </span>
                            </Autocomplete.Item>
                          )}
                        </Autocomplete.List>
                      </Autocomplete.Popup>
                    </Autocomplete.Positioner>
                  </Autocomplete.Portal>
                </Autocomplete.Root>
              </Field>
            )}
          </form.Field>

          {choices.isLoadingError && (
            <div
              role="alert"
              className="flex flex-wrap items-center gap-2 text-destructive"
            >
              任务列表加载失败，仍可手动输入任务。
              <Button
                type="button"
                size="sm"
                variant="outline"
                title={responseErrorMessage(choices.error)}
                onClick={() => void choices.refetch()}
              >
                重试
              </Button>
            </div>
          )}
          <div className="grid gap-4 sm:grid-cols-2">
            <form.Field name="type">
              {(field) => (
                <Field>
                  <FieldLabel htmlFor={field.name}>调度类型</FieldLabel>
                  <NativeSelect
                    id={field.name}
                    name={field.name}
                    value={field.state.value}
                    onChange={(e) => field.handleChange(Number(e.target.value))}
                  >
                    <option value={0}>固定间隔</option>
                    <option value={1}>Cron</option>
                  </NativeSelect>
                </Field>
              )}
            </form.Field>
            {type === 0 ? (
              <div className="grid min-w-0 grid-cols-2 gap-2">
                <form.Field name="interval_every">
                  {(field) => (
                    <Field>
                      <FieldLabel htmlFor={field.name}>间隔</FieldLabel>
                      <Input
                        id={field.name}
                        name={field.name}
                        type="number"
                        min={1}
                        value={field.state.value}
                        required
                        onChange={(e) => field.handleChange(e.target.value)}
                      />
                    </Field>
                  )}
                </form.Field>
                <form.Field name="interval_period">
                  {(field) => (
                    <Field>
                      <FieldLabel htmlFor={field.name}>单位</FieldLabel>
                      <NativeSelect
                        id={field.name}
                        name={field.name}
                        value={field.state.value}
                        onChange={(e) => field.handleChange(e.target.value)}
                      >
                        {Object.entries(units).map(([key, label]) => (
                          <option key={key} value={key}>
                            {label}
                          </option>
                        ))}
                      </NativeSelect>
                    </Field>
                  )}
                </form.Field>
              </div>
            ) : (
              <form.Field name="crontab">
                {(field) => (
                  <Field>
                    <FieldLabel htmlFor={field.name}>Cron 表达式</FieldLabel>
                    <Input
                      id={field.name}
                      name={field.name}
                      value={field.state.value}
                      required
                      onChange={(e) => field.handleChange(e.target.value)}
                    />
                  </Field>
                )}
              </form.Field>
            )}
          </div>
          <label className="flex items-center gap-2" htmlFor="only-once">
            <form.Field name="one_off">
              {(field) => (
                <Checkbox
                  id="only-once"
                  aria-label="仅执行一次"
                  checked={field.state.value}
                  onCheckedChange={(checked) =>
                    field.handleChange(checked === true)
                  }
                />
              )}
            </form.Field>
            仅执行一次
          </label>
          <FieldGroup className="grid gap-4 sm:grid-cols-2">
            <form.Field
              name="args"
              validators={{ onSubmit: taskArguments.shape.args }}
            >
              {(field) => (
                <Field className="min-w-0">
                  <FieldLabel id="args-label">位置参数</FieldLabel>
                  <Suspense fallback={<Spinner />}>
                    <JsonEditor
                      labelId="args-label"
                      value={field.state.value}
                      onChange={field.handleChange}
                    />
                  </Suspense>
                  {field.state.meta.errors[0] && (
                    <p role="alert" className="text-destructive">
                      {field.state.meta.errors[0]?.message}
                    </p>
                  )}
                </Field>
              )}
            </form.Field>
            <form.Field
              name="kwargs"
              validators={{ onSubmit: taskArguments.shape.kwargs }}
            >
              {(field) => (
                <Field className="min-w-0">
                  <FieldLabel id="kwargs-label">关键字参数</FieldLabel>
                  <Suspense fallback={<Spinner />}>
                    <JsonEditor
                      labelId="kwargs-label"
                      value={field.state.value}
                      onChange={field.handleChange}
                    />
                  </Suspense>
                  {field.state.meta.errors[0] && (
                    <p role="alert" className="text-destructive">
                      {field.state.meta.errors[0]?.message}
                    </p>
                  )}
                </Field>
              )}
            </form.Field>
          </FieldGroup>
          <details
            open={
              !!(
                row?.expire_time ||
                row?.expire_seconds != null ||
                row?.start_time ||
                row?.queue ||
                row?.exchange ||
                row?.routing_key
              )
            }
          >
            <summary className="cursor-pointer font-medium">
              执行时间与队列
            </summary>
            <div className="mt-3 grid gap-4 sm:grid-cols-2">
              <form.Field name="start_time">
                {(field) => (
                  <Field>
                    <FieldLabel htmlFor={field.name}>开始时间</FieldLabel>
                    <Input
                      id={field.name}
                      type="datetime-local"
                      step="1"
                      name={field.name}
                      value={field.state.value}
                      onChange={(e) => field.handleChange(e.target.value)}
                    />
                  </Field>
                )}
              </form.Field>
              <form.Field name="expiry">
                {(field) => (
                  <Field>
                    <FieldLabel htmlFor={field.name}>过期方式</FieldLabel>
                    <NativeSelect
                      id={field.name}
                      name={field.name}
                      value={field.state.value}
                      onChange={(e) => field.handleChange(e.target.value)}
                    >
                      <option value="none">不过期</option>
                      <option value="until">指定截止时间</option>
                      <option value="seconds">按秒设置</option>
                    </NativeSelect>
                  </Field>
                )}
              </form.Field>
              {expiry === 'until' && (
                <form.Field name="expire_time">
                  {(field) => (
                    <Field>
                      <FieldLabel htmlFor={field.name}>截止时间</FieldLabel>
                      <Input
                        id={field.name}
                        type="datetime-local"
                        step="1"
                        name={field.name}
                        value={field.state.value}
                        required
                        onChange={(e) => field.handleChange(e.target.value)}
                      />
                    </Field>
                  )}
                </form.Field>
              )}
              {expiry === 'seconds' && (
                <form.Field name="expire_seconds">
                  {(field) => (
                    <Field>
                      <FieldLabel htmlFor={field.name}>过期秒数</FieldLabel>
                      <Input
                        id={field.name}
                        type="number"
                        min={0}
                        name={field.name}
                        value={field.state.value}
                        required
                        onChange={(e) => field.handleChange(e.target.value)}
                      />
                    </Field>
                  )}
                </form.Field>
              )}
              <form.Field name="queue">
                {(field) => (
                  <Field>
                    <FieldLabel htmlFor={field.name}>队列</FieldLabel>
                    <Input
                      id={field.name}
                      name={field.name}
                      value={field.state.value}
                      onChange={(e) => field.handleChange(e.target.value)}
                    />
                  </Field>
                )}
              </form.Field>
              <form.Field name="exchange">
                {(field) => (
                  <Field>
                    <FieldLabel htmlFor={field.name}>交换机</FieldLabel>
                    <Input
                      id={field.name}
                      name={field.name}
                      value={field.state.value}
                      onChange={(e) => field.handleChange(e.target.value)}
                    />
                  </Field>
                )}
              </form.Field>
              <form.Field name="routing_key">
                {(field) => (
                  <Field>
                    <FieldLabel htmlFor={field.name}>路由键</FieldLabel>
                    <Input
                      id={field.name}
                      name={field.name}
                      value={field.state.value}
                      onChange={(e) => field.handleChange(e.target.value)}
                    />
                  </Field>
                )}
              </form.Field>
            </div>
          </details>
          <Field>
            <FieldLabel htmlFor="schedule-note">备注</FieldLabel>
            <form.Field name="remark">
              {(field) => (
                <Textarea
                  id="schedule-note"
                  name={field.name}
                  rows={2}
                  value={field.state.value}
                  onChange={(e) => field.handleChange(e.target.value)}
                />
              )}
            </form.Field>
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
  )
}

export function ScheduleEditor({ row }: { row?: Schedule }) {
  const [open, setOpen] = useState(false)
  const client = useQueryClient()
  const save = useMutation({
    mutationFn: (data: ScheduleInput) =>
      row ? updateSchedule(row.id, data) : createSchedule(data),
    onSuccess: () => {
      void client.invalidateQueries({
        queryKey: row ? scheduleListKey : schedulesKey,
      })
      setOpen(false)
      toast.success(row ? '任务已更新' : '任务已创建')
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
        {row ? (
          <Button type="button" size="sm" variant="ghost">
            编辑
          </Button>
        ) : (
          <Button type="button">
            <Plus />
            新增任务
          </Button>
        )}
      </DialogTrigger>
      {open && <ScheduleForm row={row} save={save} />}
    </Dialog>
  )
}
