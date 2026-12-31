import { Autocomplete } from '@base-ui/react/autocomplete'
import { useForm, useStore } from '@tanstack/react-form'
import {
  type UseMutationResult,
  useMutation,
  useQueryClient,
} from '@tanstack/react-query'
import { Plus } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'
import {
  type Config,
  type ConfigInput,
  createConfig,
  updateConfig,
} from '@/api/plugins/config'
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
import { Field, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { NativeSelect } from '@/components/ui/native-select'
import { Textarea } from '@/components/ui/textarea'
import { groups, secret, switches } from './display.config'

function ConfigForm({
  row,
  action,
}: {
  row?: Config
  action: UseMutationResult<unknown, Error, ConfigInput>
}) {
  const form = useForm({
    defaultValues: {
      name: row?.name ?? '',
      type: row?.type ?? '',
      key: row?.key ?? '',
      value: row?.value ?? '',
      is_frontend: row?.is_frontend ?? false,
      remark: row?.remark ?? '',
    },
    onSubmit: ({ value }) =>
      action.mutate({
        ...value,
        name: value.name.trim(),
        type: value.type.trim() || null,
        key: value.key.trim(),
        remark: value.remark.trim() || null,
      }),
  })
  const key = useStore(form.store, (s) => s.values.key.trim())
  return (
    <DialogContent
      onEscapeKeyDown={preserveDialogOnEscape}
      aria-describedby={undefined}
      showCloseButton={!action.isPending}
    >
      <DialogHeader>
        <DialogTitle>{row ? '编辑参数' : '新增参数'}</DialogTitle>
      </DialogHeader>
      <form
        className="dialog-form"
        onSubmit={(event) => {
          event.preventDefault()
          if (!action.isPending) void form.handleSubmit()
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
          <form.Field name="type">
            {(field) => (
              <Field>
                <FieldLabel htmlFor={field.name}>类型</FieldLabel>
                <Autocomplete.Root
                  items={Object.keys(groups)}
                  value={field.state.value}
                  onValueChange={(value) => field.handleChange(value)}
                  filter={(code, q) =>
                    `${code} ${groups[code] ?? ''}`
                      .toLowerCase()
                      .includes(q.toLowerCase())
                  }
                >
                  <Autocomplete.Input
                    id={field.name}
                    name={field.name}
                    render={<Input />}
                  />
                  <Autocomplete.Portal>
                    <Autocomplete.Positioner
                      sideOffset={4}
                      className="z-50 w-(--anchor-width)"
                    >
                      <Autocomplete.Popup className="pointer-events-auto max-h-[min(16rem,var(--available-height))] overflow-auto rounded-md border bg-popover p-1 text-popover-foreground shadow-md data-empty:hidden">
                        <Autocomplete.List>
                          {(code: string) => (
                            <Autocomplete.Item
                              key={code}
                              value={code}
                              className="flex cursor-default flex-wrap items-center justify-between gap-1 rounded-sm px-2 py-1.5 text-sm wrap-anywhere data-highlighted:bg-accent"
                            >
                              <span>{code}</span>
                              <span className="text-xs text-muted-foreground">
                                {groups[code]}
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
          <form.Field name="key">
            {(field) => (
              <Field>
                <FieldLabel htmlFor={field.name}>参数键</FieldLabel>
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
          <form.Field name="value">
            {(field) => {
              const value = field.state.value
              const numeric = value === '0' || value === '1'
              const asSwitch =
                switches.has(key) &&
                (numeric || !value || /^(true|false)$/i.test(value))
              return (
                <Field>
                  <FieldLabel htmlFor={field.name}>参数值</FieldLabel>
                  {asSwitch ? (
                    <NativeSelect
                      id={field.name}
                      name={field.name}
                      value={value.toLowerCase()}
                      onChange={(e) => field.handleChange(e.target.value)}
                    >
                      {!value && <option value="">未设置</option>}
                      <option value={numeric ? '1' : 'true'}>开启</option>
                      <option value={numeric ? '0' : 'false'}>关闭</option>
                    </NativeSelect>
                  ) : (
                    <Input
                      id={field.name}
                      name={field.name}
                      type={secret(key) ? 'password' : 'text'}
                      autoComplete="off"
                      value={value}
                      onChange={(e) => field.handleChange(e.target.value)}
                    />
                  )}
                </Field>
              )
            }}
          </form.Field>
          <form.Field name="is_frontend">
            {(field) => (
              <FieldLabel htmlFor={field.name}>
                <Checkbox
                  id={field.name}
                  checked={field.state.value}
                  onCheckedChange={(checked) =>
                    field.handleChange(checked === true)
                  }
                />
                前端参数
              </FieldLabel>
            )}
          </form.Field>
          <form.Field name="remark">
            {(field) => (
              <Field>
                <FieldLabel htmlFor={field.name}>备注</FieldLabel>
                <Textarea
                  id={field.name}
                  name={field.name}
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
    </DialogContent>
  )
}
export function ConfigEditor({ row }: { row?: Config }) {
  const [open, setOpen] = useState(false)
  const client = useQueryClient()
  const action = useMutation({
    mutationFn: (input: ConfigInput) =>
      row ? updateConfig(row.id, input) : createConfig(input),
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: ['configs'] })
      setOpen(false)
      toast.success(row ? '参数已更新' : '参数已创建')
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
          <Button type="button" variant="ghost" size="sm">
            编辑
          </Button>
        ) : (
          <Button type="button">
            <Plus />
            新增参数
          </Button>
        )}
      </DialogTrigger>
      {open && <ConfigForm row={row} action={action} />}
    </Dialog>
  )
}
