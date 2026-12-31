import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Plus } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'
import { installFromGit, installZip } from '@/api/system/plugin'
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
export function InstallPlugin() {
  const [type, setType] = useState('zip')
  const [open, setOpen] = useState(false)
  const client = useQueryClient()
  const action = useMutation({
    mutationFn: (form: FormData) =>
      type === 'git'
        ? installFromGit(String(form.get('repo_url')).trim())
        : installZip(form),
    onSuccess: (message) => {
      void client.invalidateQueries({ queryKey: ['plugins'] })
      setOpen(false)
      toast.success(message)
    },
  })
  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (action.isPending) return
        action.reset()
        setType('zip')
        setOpen(next)
      }}
    >
      <DialogTrigger asChild>
        <Button type="button">
          <Plus />
          安装插件
        </Button>
      </DialogTrigger>
      <DialogContent
        aria-describedby={undefined}
        showCloseButton={!action.isPending}
      >
        <DialogHeader>
          <DialogTitle>安装插件</DialogTitle>
        </DialogHeader>

        <form
          className="dialog-form"
          onSubmit={(e) => {
            e.preventDefault()
            if (!action.isPending) action.mutate(new FormData(e.currentTarget))
          }}
        >
          <div className="dialog-body">
            <Field>
              <FieldLabel htmlFor="plugin-source">来源</FieldLabel>
              <NativeSelect
                id="plugin-source"
                value={type}
                onChange={(e) => setType(e.target.value)}
              >
                <option value="zip">ZIP 压缩包</option>
                <option value="git">Git 仓库</option>
              </NativeSelect>
            </Field>
            {type === 'git' ? (
              <Field>
                <FieldLabel htmlFor="plugin-repo_url">仓库地址</FieldLabel>
                <Input
                  id="plugin-repo_url"
                  type="url"
                  name="repo_url"
                  required
                />
              </Field>
            ) : (
              <Field>
                <FieldLabel htmlFor="plugin-file">插件包</FieldLabel>
                <Input
                  id="plugin-file"
                  name="file"
                  type="file"
                  accept=".zip"
                  required
                />
              </Field>
            )}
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
              {action.isPending ? '提交中…' : '安装'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
