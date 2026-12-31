import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { providers } from '@/api/auth/oauth'
import { getBindings, unbind } from '@/api/profile'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { authorize } from '@/navigation/oauth'
export function Bindings() {
  const client = useQueryClient()
  const query = useQuery({
    queryKey: ['account-bindings'],
    queryFn: ({ signal }) => getBindings(signal),
  })
  const remove = useMutation({
    mutationFn: unbind,
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: ['account-bindings'] })
      toast.success('绑定已解除')
    },
    meta: { notifyError: true },
  })
  if (query.isError)
    return (
      <div role="alert" className="flex items-center gap-2">
        无法读取账号绑定
        <Button
          type="button"
          variant="outline"
          onClick={() => void query.refetch()}
        >
          重试
        </Button>
      </div>
    )
  if (!query.data) return null
  return (
    <Card>
      <CardHeader>
        <CardTitle>账号绑定</CardTitle>
      </CardHeader>
      <CardContent>
        {providers.map((source) => (
          <div
            className="flex items-center justify-between border-t py-3"
            key={source}
          >
            <span>{source === 'Github' ? 'GitHub' : source}</span>
            {query.data?.includes(source) ? (
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button
                    type="button"
                    variant="destructive-ghost"
                    size="sm"
                    disabled={remove.isPending}
                  >
                    解绑
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>解绑账号</AlertDialogTitle>
                    <AlertDialogDescription>{`确定要解除与 ${source === 'Github' ? 'GitHub' : source} 的绑定吗？`}</AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>取消</AlertDialogCancel>
                    <AlertDialogAction
                      variant="destructive"
                      onClick={() => remove.mutate(source)}
                    >
                      解绑
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            ) : (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => void authorize(source, true)}
              >
                绑定
              </Button>
            )}
          </div>
        ))}
      </CardContent>
    </Card>
  )
}
