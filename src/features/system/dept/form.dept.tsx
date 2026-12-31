import { Combobox as BaseCombobox } from '@base-ui/react/combobox'
import { useForm } from '@tanstack/react-form'
import {
  type UseMutationResult,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query'
import { Plus } from 'lucide-react'
import { useMemo, useState } from 'react'
import { toast } from 'sonner'
import { accountKey } from '@/api/auth/identity'
import {
  createDepartment,
  type Department,
  type DepartmentInput,
  departmentsKey,
  departmentTree,
  updateDepartment,
} from '@/api/system/dept'
import { userListKey } from '@/api/system/user'
import { preserveDialogOnEscape } from '@/components/combobox-dialog'
import { Button } from '@/components/ui/button'
import {
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
} from '@/components/ui/combobox'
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
import { type Id, responseErrorMessage } from '@/lib/http/schema'
import { flattenTree } from '@/utils/tree'

type Target = { row?: Department; parent?: Id }
function DepartmentForm({
  row,
  parent,
  action,
}: Target & { action: UseMutationResult<unknown, Error, DepartmentInput> }) {
  const query = useQuery(departmentTree())
  const parents = useMemo(
    () =>
      BaseCombobox.createItems(
        flattenTree(query.data ?? [], { exclude: row?.id }),
        {
          getValue: ({ node }) => node.id,
          getLabel: ({ node }) => node.name,
        },
      ),
    [query.data, row?.id],
  )
  const form = useForm({
    defaultValues: {
      name: row?.name ?? '',
      parent_id: row?.parent_id ?? parent ?? null,
      leader: row?.leader ?? '',
      phone: row?.phone ?? '',
      email: row?.email ?? '',
      sort: row?.sort ?? 0,
      status: row?.status ?? 1,
    },
    onSubmit: ({ value: values }) =>
      action.mutate({
        ...values,
        name: values.name.trim(),
        leader: values.leader.trim() || null,
        phone: values.phone.trim() || null,
        email: values.email.trim() || null,
      }),
  })
  return (
    <DialogContent
      onEscapeKeyDown={preserveDialogOnEscape}
      aria-describedby={undefined}
      showCloseButton={!action.isPending}
    >
      <DialogHeader>
        <DialogTitle>{row ? '编辑部门' : '新增部门'}</DialogTitle>
      </DialogHeader>

      {query.isPending || query.error ? (
        <div className="dialog-body">
          {query.error ? (
            <div
              role="alert"
              className="flex flex-wrap items-center gap-2 text-destructive"
            >
              {responseErrorMessage(query.error)}
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => void query.refetch()}
              >
                重试
              </Button>
            </div>
          ) : (
            <Spinner className="mx-auto my-4" />
          )}
        </div>
      ) : (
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
                  <FieldLabel htmlFor={field.name}>部门名称</FieldLabel>
                  <Input
                    id={field.name}
                    required
                    value={field.state.value}
                    onChange={(e) => field.handleChange(e.target.value)}
                  />
                </Field>
              )}
            </form.Field>
            <form.Field name="parent_id">
              {(field) => (
                <Field>
                  <FieldLabel htmlFor={field.name}>上级部门</FieldLabel>
                  <Combobox
                    items={parents}
                    value={field.state.value}
                    onValueChange={(id) => field.handleChange(id)}
                  >
                    <ComboboxInput
                      id={field.name}
                      showClear
                      placeholder="顶级部门"
                    />
                    <ComboboxContent className="pointer-events-auto min-w-52">
                      <ComboboxEmpty>无匹配项</ComboboxEmpty>
                      <ComboboxList>
                        {({ node, level }) => (
                          <ComboboxItem key={node.id} value={node.id}>
                            <span style={{ paddingInlineStart: level * 16 }}>
                              {node.name}
                            </span>
                          </ComboboxItem>
                        )}
                      </ComboboxList>
                    </ComboboxContent>
                  </Combobox>
                </Field>
              )}
            </form.Field>
            <FieldGroup className="grid gap-4 sm:grid-cols-2">
              <form.Field name="leader">
                {(field) => (
                  <Field>
                    <FieldLabel htmlFor={field.name}>负责人</FieldLabel>
                    <Input
                      id={field.name}
                      value={field.state.value}
                      onChange={(e) => field.handleChange(e.target.value)}
                    />
                  </Field>
                )}
              </form.Field>
              <form.Field name="phone">
                {(field) => (
                  <Field>
                    <FieldLabel htmlFor={field.name}>联系电话</FieldLabel>
                    <Input
                      id={field.name}
                      type="tel"
                      value={field.state.value}
                      onChange={(e) => field.handleChange(e.target.value)}
                    />
                  </Field>
                )}
              </form.Field>
            </FieldGroup>
            <form.Field name="email">
              {(field) => (
                <Field>
                  <FieldLabel htmlFor={field.name}>邮箱</FieldLabel>
                  <Input
                    id={field.name}
                    type="email"
                    value={field.state.value}
                    onChange={(e) => field.handleChange(e.target.value)}
                  />
                </Field>
              )}
            </form.Field>
            <FieldGroup className="grid gap-4 sm:grid-cols-2">
              <form.Field name="sort">
                {(field) => (
                  <Field>
                    <FieldLabel htmlFor={field.name}>排序</FieldLabel>
                    <Input
                      id={field.name}
                      type="number"
                      required
                      value={
                        Number.isNaN(field.state.value) ? '' : field.state.value
                      }
                      onChange={(e) =>
                        field.handleChange(e.target.valueAsNumber)
                      }
                    />
                  </Field>
                )}
              </form.Field>
              <form.Field name="status">
                {(field) => (
                  <Field>
                    <FieldLabel htmlFor={field.name}>状态</FieldLabel>
                    <NativeSelect
                      id={field.name}
                      value={field.state.value}
                      onChange={(e) =>
                        field.handleChange(Number(e.target.value))
                      }
                    >
                      <option value="1">启用</option>
                      <option value="0">停用</option>
                    </NativeSelect>
                  </Field>
                )}
              </form.Field>
            </FieldGroup>
            {action.error && (
              <p role="alert" className="text-destructive">
                {action.error.message}
              </p>
            )}
          </div>
          <DialogFooter>
            <DialogClose asChild>
              <Button
                type="button"
                variant="outline"
                disabled={action.isPending}
              >
                取消
              </Button>
            </DialogClose>
            <Button type="submit" disabled={action.isPending}>
              {action.isPending ? '提交中…' : '保存'}
            </Button>
          </DialogFooter>
        </form>
      )}
    </DialogContent>
  )
}
export function DepartmentEditor({ row, parent }: Target) {
  const [open, setOpen] = useState(false)
  const client = useQueryClient()
  const action = useMutation({
    mutationFn: (data: DepartmentInput) =>
      row ? updateDepartment(row.id, data) : createDepartment(data),
    onSuccess: (_, values) => {
      setOpen(false)
      toast.success(row ? '部门已更新' : '部门已创建')
      void client.invalidateQueries({ queryKey: departmentsKey })
      if (row && values.name !== row.name) {
        void client.invalidateQueries({ queryKey: userListKey })
        void client.invalidateQueries({ queryKey: accountKey })
      }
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
        ) : parent != null ? (
          <Button type="button" size="sm" variant="ghost">
            新增下级
          </Button>
        ) : (
          <Button type="button">
            <Plus />
            新增部门
          </Button>
        )}
      </DialogTrigger>
      {open && <DepartmentForm row={row} parent={parent} action={action} />}
    </Dialog>
  )
}
