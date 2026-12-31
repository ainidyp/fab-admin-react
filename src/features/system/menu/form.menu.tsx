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
import { accessKey } from '@/api/auth/identity'
import {
  createMenu,
  type MenuInput,
  type MenuItem,
  menusKey,
  systemMenus,
  updateMenu,
} from '@/api/system/menu'
import { preserveDialogOnEscape } from '@/components/combobox-dialog'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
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
import { Field, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { NativeSelect } from '@/components/ui/native-select'
import { Spinner } from '@/components/ui/spinner'
import { Textarea } from '@/components/ui/textarea'
import { type Id, responseErrorMessage } from '@/lib/http/schema'
import { resolveMenuTitle } from '@/navigation/menu'
import { flattenTree } from '@/utils/tree'
import { menuFormValues, menuInput, menuTypes } from './schema.menu'

type Target = { row?: MenuItem; parent?: Id }
function MenuForm({
  row,
  parent,
  save,
}: Target & {
  save: UseMutationResult<unknown, Error, MenuInput>
}) {
  const tree = useQuery(systemMenus())
  const parents = useMemo(
    () =>
      BaseCombobox.createItems(
        flattenTree(tree.data ?? [], { exclude: row?.id }).filter(
          ({ node }) => node.type !== 2,
        ),
        {
          getValue: ({ node }) => node.id,
          getLabel: ({ node }) => resolveMenuTitle(node.title, node.path),
        },
      ),
    [tree.data, row?.id],
  )
  const form = useForm({
    defaultValues: menuFormValues(row, parent),
    onSubmit: ({ value }) => save.mutate(menuInput(value, row)),
  })
  const type = useStore(form.store, (s) => s.values.type)
  return (
    <DialogContent
      onEscapeKeyDown={preserveDialogOnEscape}
      aria-describedby={undefined}
      className="sm:max-w-2xl"
      showCloseButton={!save.isPending}
    >
      <DialogHeader>
        <DialogTitle>{row ? '编辑菜单' : '新增菜单'}</DialogTitle>
      </DialogHeader>

      <form
        className="dialog-form"
        onSubmit={(e) => {
          e.preventDefault()
          if (tree.isSuccess && !save.isPending) void form.handleSubmit()
        }}
      >
        <div className="dialog-body">
          <div className="grid gap-4 sm:grid-cols-2">
            {tree.isPending ? (
              <Spinner className="my-4 justify-self-center" />
            ) : tree.error ? (
              <div
                role="alert"
                className="flex flex-wrap items-center gap-2 text-destructive"
              >
                {responseErrorMessage(tree.error)}
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => void tree.refetch()}
                >
                  重试
                </Button>
              </div>
            ) : (
              <form.Field name="parent_id">
                {(field) => (
                  <Field>
                    <FieldLabel htmlFor={field.name}>上级菜单</FieldLabel>
                    <Combobox
                      items={parents}
                      value={field.state.value}
                      onValueChange={(id) => field.handleChange(id)}
                    >
                      <ComboboxInput
                        id={field.name}
                        showClear
                        placeholder="顶级"
                      />
                      <ComboboxContent className="pointer-events-auto min-w-52">
                        <ComboboxEmpty>无匹配项</ComboboxEmpty>
                        <ComboboxList>
                          {({ node, level }) => (
                            <ComboboxItem key={node.id} value={node.id}>
                              <span style={{ paddingInlineStart: level * 16 }}>
                                {resolveMenuTitle(node.title, node.path)}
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
            <form.Field name="type">
              {(field) => (
                <Field>
                  <FieldLabel htmlFor={field.name}>类型</FieldLabel>
                  <NativeSelect
                    id={field.name}
                    name={field.name}
                    value={field.state.value}
                    onChange={(e) => field.handleChange(Number(e.target.value))}
                  >
                    {menuTypes.map((type, i) => (
                      <option key={type} value={i}>
                        {type}
                      </option>
                    ))}
                  </NativeSelect>
                </Field>
              )}
            </form.Field>
            <form.Field name="title">
              {(field) => (
                <Field>
                  <FieldLabel htmlFor={field.name}>菜单标题</FieldLabel>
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
            <form.Field name="name">
              {(field) => (
                <Field>
                  <FieldLabel htmlFor={field.name}>菜单名称</FieldLabel>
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
            {type !== 2 && (
              <>
                <form.Field name="path">
                  {(field) => (
                    <Field>
                      <FieldLabel htmlFor={field.name}>路由地址</FieldLabel>
                      <Input
                        id={field.name}
                        name={field.name}
                        value={field.state.value}
                        onChange={(e) => field.handleChange(e.target.value)}
                      />
                    </Field>
                  )}
                </form.Field>
                <form.Field name="icon">
                  {(field) => (
                    <Field>
                      <FieldLabel htmlFor={field.name}>图标</FieldLabel>
                      <Input
                        id={field.name}
                        name={field.name}
                        value={field.state.value}
                        onChange={(e) => field.handleChange(e.target.value)}
                      />
                    </Field>
                  )}
                </form.Field>
              </>
            )}
            {type !== 2 && type !== 0 && (
              <form.Field name="component">
                {(field) => (
                  <Field>
                    <FieldLabel htmlFor={field.name}>组件</FieldLabel>
                    <Input
                      id={field.name}
                      name={field.name}
                      value={field.state.value}
                      onChange={(e) => field.handleChange(e.target.value)}
                    />
                  </Field>
                )}
              </form.Field>
            )}
            {type >= 3 && (
              <form.Field name="link">
                {(field) => (
                  <Field>
                    <FieldLabel htmlFor={field.name}>链接</FieldLabel>
                    <Input
                      id={field.name}
                      name={field.name}
                      value={field.state.value}
                      type="url"
                      required
                      onChange={(e) => field.handleChange(e.target.value)}
                    />
                  </Field>
                )}
              </form.Field>
            )}
            <form.Field name="perms">
              {(field) => (
                <Field>
                  <FieldLabel htmlFor={field.name}>权限码</FieldLabel>
                  <Input
                    id={field.name}
                    name={field.name}
                    value={field.state.value}
                    onChange={(e) => field.handleChange(e.target.value)}
                  />
                </Field>
              )}
            </form.Field>
            <form.Field name="sort">
              {(field) => (
                <Field>
                  <FieldLabel htmlFor={field.name}>排序</FieldLabel>
                  <Input
                    id={field.name}
                    name={field.name}
                    type="number"
                    required
                    value={field.state.value}
                    onChange={(e) => field.handleChange(e.target.value)}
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
                    name={field.name}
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
          {type !== 2 && (
            <div className="flex gap-6">
              <label className="flex items-center gap-2" htmlFor="menu-display">
                <form.Field name="display">
                  {(field) => (
                    <Checkbox
                      id="menu-display"
                      aria-label="显示"
                      checked={field.state.value}
                      onCheckedChange={(v) => field.handleChange(v === true)}
                    />
                  )}
                </form.Field>
                显示
              </label>
              <label className="flex items-center gap-2" htmlFor="menu-cache">
                <form.Field name="cache">
                  {(field) => (
                    <Checkbox
                      id="menu-cache"
                      aria-label="缓存"
                      checked={field.state.value}
                      onCheckedChange={(v) => field.handleChange(v === true)}
                    />
                  )}
                </form.Field>
                缓存
              </label>
            </div>
          )}
          <Field>
            <FieldLabel htmlFor="menu-note">备注</FieldLabel>
            <form.Field name="remark">
              {(field) => (
                <Textarea
                  id="menu-note"
                  rows={2}
                  name={field.name}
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
          <Button type="submit" disabled={save.isPending || !tree.isSuccess}>
            {save.isPending ? '提交中…' : '保存'}
          </Button>
        </DialogFooter>
      </form>
    </DialogContent>
  )
}

export function MenuEditor({ row, parent }: Target) {
  const [open, setOpen] = useState(false)
  const client = useQueryClient()
  const save = useMutation({
    mutationFn: (input: MenuInput) =>
      row ? updateMenu(row.id, input) : createMenu(input),
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: menusKey })
      void client.invalidateQueries({ queryKey: accessKey })
      setOpen(false)
      toast.success(row ? '菜单已更新' : '菜单已创建')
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
          <Button type="button" variant="ghost" size="sm">
            编辑
          </Button>
        ) : parent != null ? (
          <Button type="button" variant="ghost" size="sm">
            新增下级
          </Button>
        ) : (
          <Button type="button">
            <Plus />
            新增菜单
          </Button>
        )}
      </DialogTrigger>
      {open && <MenuForm row={row} parent={parent} save={save} />}
    </Dialog>
  )
}
