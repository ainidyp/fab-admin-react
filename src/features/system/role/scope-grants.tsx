import { Combobox as BaseCombobox } from '@base-ui/react/combobox'
import { useForm } from '@tanstack/react-form'
import {
  type UseMutationResult,
  useMutation,
  useQuery,
} from '@tanstack/react-query'
import { X } from 'lucide-react'
import { useMemo, useState } from 'react'
import { toast } from 'sonner'
import { scopeOptions } from '@/api/system/data-scope'
import {
  assignScopes,
  getRoleScopes,
  type Role,
  rolesKey,
} from '@/api/system/role'
import { preserveDialogOnEscape } from '@/components/combobox-dialog'
import { Button } from '@/components/ui/button'
import {
  Combobox,
  ComboboxChip,
  ComboboxChips,
  ComboboxChipsInput,
  ComboboxContent,
  ComboboxEmpty,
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
import { Spinner } from '@/components/ui/spinner'
import { type Id, responseErrorMessage } from '@/lib/http/schema'

function Choices({
  role,
  action,
}: {
  role: Role
  action: UseMutationResult<unknown, Error, Id[]>
}) {
  const { id } = role
  const title = `${role.name} · 数据范围`
  const choices = useQuery(scopeOptions)
  const selected = useQuery({
    queryKey: [...rolesKey, id, 'scopes'],
    gcTime: 0,
    queryFn: ({ signal }) => getRoleScopes(id, signal),
  })
  const anchor = useComboboxAnchor()
  const items = useMemo(
    () =>
      BaseCombobox.createItems(choices.data, {
        getValue: (item) => item.id,
        getLabel: (item) => item.name,
      }),
    [choices.data],
  )
  const labels = useMemo(
    () => new Map(choices.data?.map((item) => [item.id, item.name])),
    [choices.data],
  )
  const form = useForm({
    defaultValues: {
      scopeIds: selected.data?.filter((id) => labels.has(id)) ?? ([] as Id[]),
    },
    onSubmit: ({ value }) => {
      const hidden = selected.data?.filter((id) => !labels.has(id)) ?? []
      action.mutate([...value.scopeIds, ...hidden])
    },
  })
  if (!choices.isSuccess || !selected.isSuccess) {
    const query = !choices.isSuccess ? choices : selected
    return (
      <DialogContent aria-describedby={undefined}>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
        </DialogHeader>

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
      </DialogContent>
    )
  }
  return (
    <DialogContent
      onEscapeKeyDown={preserveDialogOnEscape}
      aria-describedby={undefined}
      showCloseButton={!action.isPending}
    >
      <DialogHeader>
        <DialogTitle>{title}</DialogTitle>
      </DialogHeader>

      <form
        className="dialog-form"
        onSubmit={(e) => {
          e.preventDefault()
          if (!action.isPending) void form.handleSubmit()
        }}
      >
        <div className="dialog-body">
          {choices.data && (
            <form.Field name="scopeIds">
              {(field) => (
                <Combobox
                  multiple
                  items={items}
                  value={field.state.value}
                  onValueChange={(value) => field.handleChange(value)}
                >
                  <ComboboxChips
                    ref={anchor}
                    className="max-h-52 overflow-auto"
                  >
                    {field.state.value.map((id) => {
                      const name = labels.get(id)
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
                      aria-label="数据范围"
                      placeholder="搜索数据范围"
                    />
                  </ComboboxChips>
                  <ComboboxContent
                    anchor={anchor}
                    className="pointer-events-auto"
                  >
                    <ComboboxEmpty>无匹配数据范围</ComboboxEmpty>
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
          )}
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
          <Button
            type="submit"
            disabled={action.isPending || !choices.data.length}
          >
            {action.isPending ? '提交中…' : '保存'}
          </Button>
        </DialogFooter>
      </form>
    </DialogContent>
  )
}

export function ScopeGrants({ role }: { role: Role }) {
  const [open, setOpen] = useState(false)
  const { id } = role
  const action = useMutation({
    mutationFn: (ids: Id[]) => assignScopes(id, ids),
    onSuccess: () => {
      setOpen(false)
      toast.success('角色数据范围已更新')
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
        <Button type="button" variant="ghost" size="sm">
          数据范围
        </Button>
      </DialogTrigger>
      {open && <Choices role={role} action={action} />}
    </Dialog>
  )
}
