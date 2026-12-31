import { Combobox as BaseCombobox } from '@base-ui/react/combobox'
import { useForm } from '@tanstack/react-form'
import {
  type UseMutationResult,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query'
import { Plus, X } from 'lucide-react'
import { useMemo, useState } from 'react'
import { toast } from 'sonner'
import { identityKey } from '@/api/auth/identity'
import { departmentsKey, departmentTree } from '@/api/system/dept'
import { roleOptions } from '@/api/system/role'
import {
  createUser,
  type User,
  updateUser,
  userListKey,
  usersKey,
} from '@/api/system/user'
import { preserveDialogOnEscape } from '@/components/combobox-dialog'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Combobox,
  ComboboxChip,
  ComboboxChips,
  ComboboxChipsInput,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
  useComboboxAnchor,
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
import { Field, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { Spinner } from '@/components/ui/spinner'
import { usePermissions } from '@/hooks/use-session'
import { responseErrorMessage } from '@/lib/http/schema'
import { flattenTree } from '@/utils/tree'
import {
  createUserInput,
  type UserValues,
  updateUserInput,
  userFormValues,
} from './schema.user'

function UserForm({
  row,
  action,
}: {
  row?: User
  action: UseMutationResult<unknown, Error, UserValues>
}) {
  const roles = useQuery(roleOptions)
  const depts = useQuery(departmentTree())
  const ready = roles.isSuccess && depts.isSuccess
  const form = useForm({
    defaultValues: userFormValues(row),
    onSubmit: ({ value }) => action.mutate(value),
  })
  const departmentRows = useMemo(
    () =>
      BaseCombobox.createItems(flattenTree(depts.data ?? []), {
        getValue: ({ node }) => node.id,
        getLabel: ({ node }) => node.name,
      }),
    [depts.data],
  )
  const anchor = useComboboxAnchor()
  const items = useMemo(
    () =>
      BaseCombobox.createItems(roles.data, {
        getValue: (item) => item.id,
        getLabel: (item) => item.name,
      }),
    [roles.data],
  )
  const labels = useMemo(
    () => new Map(roles.data?.map((item) => [item.id, item.name])),
    [roles.data],
  )
  const unavailable = row?.roles.filter((role) => !labels.has(role.id))
  return (
    <DialogContent
      onEscapeKeyDown={preserveDialogOnEscape}
      aria-describedby={undefined}
      className="sm:max-w-2xl"
      showCloseButton={!action.isPending}
    >
      <DialogHeader>
        <DialogTitle>{row ? '编辑用户' : '新增用户'}</DialogTitle>
      </DialogHeader>

      <form
        className="dialog-form"
        onSubmit={(e) => {
          e.preventDefault()
          if (ready && !action.isPending) void form.handleSubmit()
        }}
      >
        <div className="dialog-body">
          <div className="grid gap-4 sm:grid-cols-2">
            <form.Field name="username">
              {(field) => (
                <Field>
                  <FieldLabel htmlFor={field.name}>用户名</FieldLabel>
                  <Input
                    id={field.name}
                    name={field.name}
                    required
                    autoComplete="off"
                    value={field.state.value}
                    onChange={(e) => field.handleChange(e.target.value)}
                  />
                </Field>
              )}
            </form.Field>
            <form.Field name="nickname">
              {(field) => (
                <Field>
                  <FieldLabel htmlFor={field.name}>昵称</FieldLabel>
                  <Input
                    id={field.name}
                    name={field.name}
                    required={!!row}
                    value={field.state.value}
                    onChange={(e) => field.handleChange(e.target.value)}
                  />
                </Field>
              )}
            </form.Field>
            {!row && (
              <form.Field name="password">
                {(field) => (
                  <Field>
                    <FieldLabel htmlFor={field.name}>初始密码</FieldLabel>
                    <Input
                      id={field.name}
                      name={field.name}
                      type="password"
                      autoComplete="new-password"
                      required
                      value={field.state.value}
                      onChange={(e) => field.handleChange(e.target.value)}
                    />
                  </Field>
                )}
              </form.Field>
            )}
            {depts.isPending ? (
              <Spinner className="my-4 justify-self-center" />
            ) : depts.error ? (
              <div
                role="alert"
                className="flex flex-wrap items-center gap-2 text-destructive"
              >
                {responseErrorMessage(depts.error)}
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => void depts.refetch()}
                >
                  重试
                </Button>
              </div>
            ) : (
              <form.Field name="dept_id">
                {(field) => (
                  <Field>
                    <FieldLabel htmlFor={field.name}>所属部门</FieldLabel>
                    <Combobox
                      items={departmentRows}
                      value={field.state.value}
                      onValueChange={(id) => field.handleChange(id)}
                      required={!row}
                      itemToStringLabel={(id) => row?.dept?.name ?? String(id)}
                    >
                      <ComboboxInput
                        id={field.name}
                        showClear
                        placeholder="选择部门"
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
            )}
            <form.Field name="email">
              {(field) => (
                <Field>
                  <FieldLabel htmlFor={field.name}>邮箱</FieldLabel>
                  <Input
                    id={field.name}
                    name={field.name}
                    type="email"
                    value={field.state.value}
                    onChange={(e) => field.handleChange(e.target.value)}
                  />
                </Field>
              )}
            </form.Field>
            <form.Field name="phone">
              {(field) => (
                <Field className={row ? 'sm:col-span-2' : undefined}>
                  <FieldLabel htmlFor={field.name}>手机号</FieldLabel>
                  <Input
                    id={field.name}
                    name={field.name}
                    type="tel"
                    value={field.state.value}
                    onChange={(e) => field.handleChange(e.target.value)}
                  />
                </Field>
              )}
            </form.Field>
          </div>
          <fieldset>
            <legend className="mb-2 font-medium">角色</legend>
            {roles.isPending ? (
              <Spinner className="my-4 justify-self-center" />
            ) : roles.error ? (
              <div
                role="alert"
                className="flex flex-wrap items-center gap-2 text-destructive"
              >
                {responseErrorMessage(roles.error)}
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => void roles.refetch()}
                >
                  重试
                </Button>
              </div>
            ) : (
              <>
                <form.Field name="role_ids">
                  {(field) => (
                    <Combobox
                      multiple
                      items={items}
                      value={field.state.value.filter((id) => labels.has(id))}
                      onValueChange={(value) =>
                        field.handleChange([
                          ...value,
                          ...(unavailable ?? []).map((role) => role.id),
                        ])
                      }
                    >
                      <ComboboxChips
                        ref={anchor}
                        className="max-h-52 overflow-auto"
                      >
                        {field.state.value.map((id) => {
                          const name = labels.get(id)
                          if (name === undefined) return null
                          return (
                            <ComboboxChip key={id} showRemove={false}>
                              {name}
                              <BaseCombobox.ChipRemove
                                aria-label={`移除${name}`}
                                render={
                                  <Button
                                    type="button"
                                    size="icon-xs"
                                    variant="ghost"
                                  />
                                }
                              >
                                <X className="size-3" />
                              </BaseCombobox.ChipRemove>
                            </ComboboxChip>
                          )
                        })}
                        <ComboboxChipsInput
                          aria-label="角色"
                          placeholder="搜索角色"
                        />
                      </ComboboxChips>
                      <ComboboxContent
                        anchor={anchor}
                        className="pointer-events-auto"
                      >
                        <ComboboxEmpty>无匹配角色</ComboboxEmpty>
                        <ComboboxList>
                          {({ id, name }) => (
                            <ComboboxItem key={id} value={id}>
                              {name}
                            </ComboboxItem>
                          )}
                        </ComboboxList>
                      </ComboboxContent>
                    </Combobox>
                  )}
                </form.Field>
                {unavailable?.map((role) => (
                  <Badge
                    className="mt-2 mr-2"
                    key={role.id}
                    variant="secondary"
                    aria-disabled="true"
                  >
                    {role.name}
                  </Badge>
                ))}
              </>
            )}
          </fieldset>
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
          <Button type="submit" disabled={action.isPending || !ready}>
            {action.isPending ? '提交中…' : '保存'}
          </Button>
        </DialogFooter>
      </form>
    </DialogContent>
  )
}

export function Editor({ row }: { row?: User }) {
  const [open, setOpen] = useState(false)
  const { user } = usePermissions()
  const client = useQueryClient()
  const action = useMutation({
    mutationFn: (values: UserValues) => {
      return row
        ? updateUser(row.id, updateUserInput(values, row))
        : createUser(createUserInput(values))
    },
    onSuccess: () => {
      setOpen(false)
      toast.success(row ? '用户已更新' : '用户已创建')
      void client.invalidateQueries({
        queryKey: row ? userListKey : usersKey,
      })
      if (row && row.id === user?.id) {
        void client.invalidateQueries({ queryKey: identityKey })
        void client.invalidateQueries({ queryKey: departmentsKey })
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
          <Button type="button" variant="ghost" size="sm">
            编辑
          </Button>
        ) : (
          <Button type="button">
            <Plus />
            新增用户
          </Button>
        )}
      </DialogTrigger>
      {open && <UserForm row={row} action={action} />}
    </Dialog>
  )
}
