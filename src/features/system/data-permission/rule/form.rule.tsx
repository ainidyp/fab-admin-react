import { Combobox as BaseCombobox } from '@base-ui/react/combobox'
import { useForm, useStore } from '@tanstack/react-form'
import {
  type UseMutationResult,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query'
import { Plus } from 'lucide-react'
import { useMemo, useState } from 'react'
import { toast } from 'sonner'
import {
  createRule,
  modelColumns,
  type Rule,
  type RuleInput,
  ruleModels,
  rulesKey,
  templateVariables,
  updateRule,
} from '@/api/system/data-rule'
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
import { responseErrorMessage } from '@/lib/http/schema'
import { expressions, fieldName, modelName } from './schema.rule'

function RuleForm({
  row,
  action,
}: {
  row?: Rule
  action: UseMutationResult<unknown, Error, RuleInput>
}) {
  const form = useForm({
    defaultValues: {
      name: row?.name ?? '',
      model: row?.model ?? '',
      column: row?.column ?? '',
      operator: row?.operator ?? 0,
      expression: row?.expression ?? 0,
      value: row?.value ?? '',
    },
    onSubmit: ({ value: values }) =>
      action.mutate({
        ...values,
        name: values.name.trim(),
        value: values.value.trim(),
      }),
  })
  const model = useStore(form.store, (s) => s.values.model)
  const expression = useStore(form.store, (s) => s.values.expression)
  const models = useQuery({
    queryKey: ['rule-models'],
    queryFn: ({ signal }) => ruleModels(signal),
  })
  const columns = useQuery({
    queryKey: ['rule-models', model, 'columns'],
    enabled: !!model,
    queryFn: ({ signal }) => modelColumns(model, signal),
  })
  const fields = useMemo(
    () =>
      BaseCombobox.createItems(columns.data, {
        getValue: (column) => column.key,
        getLabel: (column) => column.comment || fieldName(column.key),
      }),
    [columns.data],
  )
  const variables = useQuery(templateVariables)
  const ready = models.isSuccess && columns.isSuccess
  return (
    <DialogContent
      onEscapeKeyDown={preserveDialogOnEscape}
      aria-describedby={undefined}
      showCloseButton={!action.isPending}
    >
      <DialogHeader>
        <DialogTitle>{row ? '编辑规则' : '新增规则'}</DialogTitle>
      </DialogHeader>

      <form
        className="dialog-form"
        onSubmit={(e) => {
          e.preventDefault()
          if (ready && !action.isPending) void form.handleSubmit()
        }}
      >
        <div className="dialog-body">
          <form.Field name="name">
            {(field) => (
              <Field>
                <FieldLabel htmlFor={field.name}>规则名称</FieldLabel>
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
          {models.isPending ? (
            <Spinner className="mx-auto my-4" />
          ) : models.error ? (
            <div
              role="alert"
              className="flex flex-wrap items-center gap-2 text-destructive"
            >
              {responseErrorMessage(models.error)}
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => void models.refetch()}
              >
                重试
              </Button>
            </div>
          ) : (
            <form.Field
              name="model"
              listeners={{ onChange: () => form.setFieldValue('column', '') }}
            >
              {(field) => (
                <Field>
                  <FieldLabel htmlFor={field.name}>模型</FieldLabel>
                  <Combobox
                    items={models.data}
                    required
                    value={field.state.value || null}
                    onValueChange={(value) => field.handleChange(value ?? '')}
                    itemToStringLabel={modelName}
                  >
                    <ComboboxInput
                      id={field.name}
                      placeholder="选择模型"
                      showClear
                    />
                    <ComboboxContent className="pointer-events-auto">
                      <ComboboxEmpty>无匹配模型</ComboboxEmpty>
                      <ComboboxList>
                        {(value: string) => (
                          <ComboboxItem key={value} value={value}>
                            {modelName(value)}
                          </ComboboxItem>
                        )}
                      </ComboboxList>
                    </ComboboxContent>
                  </Combobox>
                </Field>
              )}
            </form.Field>
          )}
          {model &&
            (columns.isPending ? (
              <Spinner className="mx-auto my-4" />
            ) : columns.error ? (
              <div
                role="alert"
                className="flex flex-wrap items-center gap-2 text-destructive"
              >
                {responseErrorMessage(columns.error)}
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => void columns.refetch()}
                >
                  重试
                </Button>
              </div>
            ) : (
              <form.Field name="column">
                {(field) => (
                  <Field>
                    <FieldLabel htmlFor={field.name}>字段</FieldLabel>
                    <Combobox
                      items={fields}
                      required
                      value={field.state.value || null}
                      onValueChange={(value) => field.handleChange(value ?? '')}
                      itemToStringLabel={fieldName}
                    >
                      <ComboboxInput
                        id={field.name}
                        placeholder="选择字段"
                        showClear
                      />
                      <ComboboxContent className="pointer-events-auto">
                        <ComboboxEmpty>无匹配字段</ComboboxEmpty>
                        <ComboboxList>
                          {({ key, comment }) => (
                            <ComboboxItem key={key} value={key}>
                              {comment || fieldName(key)}
                            </ComboboxItem>
                          )}
                        </ComboboxList>
                      </ComboboxContent>
                    </Combobox>
                  </Field>
                )}
              </form.Field>
            ))}
          <FieldGroup className="grid gap-4 sm:grid-cols-2">
            <form.Field name="operator">
              {(field) => (
                <Field>
                  <FieldLabel htmlFor={field.name}>逻辑关系</FieldLabel>
                  <NativeSelect
                    id={field.name}
                    name={field.name}
                    value={field.state.value}
                    onChange={(e) => field.handleChange(Number(e.target.value))}
                  >
                    <option value="0">且（AND）</option>
                    <option value="1">或（OR）</option>
                  </NativeSelect>
                </Field>
              )}
            </form.Field>
            <form.Field name="expression">
              {(field) => (
                <Field>
                  <FieldLabel htmlFor={field.name}>操作符</FieldLabel>
                  <NativeSelect
                    id={field.name}
                    name={field.name}
                    value={field.state.value}
                    onChange={(e) => field.handleChange(Number(e.target.value))}
                  >
                    {expressions.map(({ label, symbol }, index) => (
                      <option key={symbol} value={index}>
                        {label}（{symbol}）
                      </option>
                    ))}
                  </NativeSelect>
                </Field>
              )}
            </form.Field>
          </FieldGroup>
          <form.Field name="value">
            {(field) => (
              <Field>
                <FieldLabel htmlFor={field.name}>比较值</FieldLabel>
                <Input
                  id={field.name}
                  name={field.name}
                  required
                  value={field.state.value}
                  placeholder={
                    expression >= 6 ? '多个值用英文逗号分隔' : undefined
                  }
                  onChange={(e) => field.handleChange(e.target.value)}
                />
              </Field>
            )}
          </form.Field>
          {variables.isLoadingError && (
            <div
              role="alert"
              className="flex flex-wrap items-center gap-2 text-destructive"
            >
              模板变量加载失败，仍可手动输入比较值。
              <Button
                type="button"
                size="sm"
                variant="outline"
                title={responseErrorMessage(variables.error)}
                onClick={() => void variables.refetch()}
              >
                重试
              </Button>
            </div>
          )}
          {variables.data?.length ? (
            <div className="flex flex-wrap gap-2">
              {variables.data.map((v) => (
                <Button
                  type="button"
                  key={v.key}
                  variant="outline"
                  title={v.key}
                  onClick={() => form.setFieldValue('value', v.key)}
                >
                  {v.comment || v.key}
                </Button>
              ))}
            </div>
          ) : null}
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

export function RuleEditor({ row }: { row?: Rule }) {
  const [open, setOpen] = useState(false)
  const client = useQueryClient()
  const action = useMutation({
    mutationFn: (data: RuleInput) =>
      row ? updateRule(row.id, data) : createRule(data),
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: rulesKey })

      setOpen(false)
      toast.success(row ? '规则已更新' : '规则已创建')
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
            新增规则
          </Button>
        )}
      </DialogTrigger>
      {open && <RuleForm row={row} action={action} />}
    </Dialog>
  )
}
