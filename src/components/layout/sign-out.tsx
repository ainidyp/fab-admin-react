import { useMutation } from '@tanstack/react-query'
import { LogOut } from 'lucide-react'
import { toast } from 'sonner'
import { logout } from '@/api/auth/session'
import { Button } from '@/components/ui/button'
import { DropdownMenuItem } from '@/components/ui/dropdown-menu'
import { sessionMarker } from '@/lib/auth/session'

export function SignOut({ menu = false }: { menu?: boolean }) {
  const action = useMutation({
    mutationFn: logout,
    onError: () => {
      if (sessionMarker()) return
      toast.error('已退出本地账户，服务端会话未确认注销')
    },
  })
  if (menu)
    return (
      <DropdownMenuItem
        disabled={action.isPending}
        onSelect={() => action.mutate()}
      >
        <LogOut />
        退出登录
      </DropdownMenuItem>
    )
  return (
    <Button
      type="button"
      variant="ghost"
      disabled={action.isPending}
      onClick={() => action.mutate()}
    >
      <LogOut />
      退出登录
    </Button>
  )
}
