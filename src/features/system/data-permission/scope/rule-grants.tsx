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
import { ruleOptions } from '@/api/system/data-rule'
import {
  assignRules,
  type Scope,
  scopeRules,
  scopesKey,
} from '@/api/system/data-scope'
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

function ScopeRules({
  scope,
  save,
}: {
  scope: Scope
  save: UseMutationResult<unknown, Error, Id[]>
}) {
  const options = useQuery(ruleOptions)
  const assigned = useQuery({
    queryKey: [...scopesKey, scope.id, 'rules'],
    gcTime: 0,
    queryFn: ({ signal }) => scopeRules(scope.id, signal),
  })
  const anchor = useComboboxAnchor()
  const items = useMemo(
    () =>
      BaseCombobox.createItems(options.data, {
        getValue: (item) => item.id,
        getLabel: (item) => item.name,
      }),
    [options.data],
  )
  const labels = useMemo(
    () => new Map(options.data?.map((item) => [item.id, item.name])),
    [options.data],
  )
  const form = useForm({
    defaultValues: {
      ruleIds: assigned.data?.filter((id) => labels.has(id)) ?? ([] as Id[]),
    },
    onSubmit: ({ value }) => {
      const hidden = assigned.data?.filter((id) => !labels.has(id)) ?? []
      save.mutate([...value.ruleIds, ...hidden])
    },
  })
  const failure = options.error ?? assigned.error
  const loading = options.isPending || assigned.isPending
  return (
    <DialogContent
      onEscapeKeyDown={preserveDialogOnEscape}
      aria-describedby={undefined}
      showCloseButton={!save.isPending}
    >
      <DialogHeader>
        <DialogTitle>{`关联规则 · ${scope.name}`}</DialogTitle>
      </DialogHeader>

      {loading || failure ? (
        <div className="dialog-body">
          {failure ? (
            <div
              role="alert"
              className="flex flex-wrap items-center gap-2 text-destructive"
            >
              {responseErrorMessage(failure)}
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() =>
                  void (options.isError ? options : assigned).refetch()
                }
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
            if (!save.isPending) void form.handleSubmit()
          }}
        >
          <div className="dialog-body">
            {options.data && (
              <form.Field name="ruleIds">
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
                        aria-label="规则"
                        placeholder="搜索规则"
                      />
                    </ComboboxChips>
                    <ComboboxContent
                      anchor={anchor}
                      className="pointer-events-auto"
                    >
                      <ComboboxEmpty>无匹配规则</ComboboxEmpty>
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
            <Button
              type="submit"
              disabled={save.isPending || !options.data?.length}
            >
              {save.isPending ? '提交中…' : '保存'}
            </Button>
          </DialogFooter>
        </form>
      )}
    </DialogContent>
  )
}
export function RuleGrants({ scope }: { scope: Scope }) {
  const [open, setOpen] = useState(false)
  const save = useMutation({
    mutationFn: (ids: Id[]) => assignRules(scope.id, ids),
    onSuccess: () => {
      setOpen(false)
      toast.success('关联规则已更新')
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
        <Button type="button" variant="ghost" size="sm">
          关联规则
        </Button>
      </DialogTrigger>
      {open && <ScopeRules scope={scope} save={save} />}
    </Dialog>
  )
}
