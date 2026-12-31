import { Link } from '@tanstack/react-router'
import { UserRound } from 'lucide-react'
import { Fragment, type ReactNode } from 'react'
import type { Account } from '@/api/auth/identity'
import { SignOut } from '@/components/layout/sign-out'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from '@/components/ui/breadcrumb'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Separator } from '@/components/ui/separator'
import {
  SidebarInset,
  SidebarProvider,
  SidebarTrigger,
  useSidebar,
} from '@/components/ui/sidebar'
import type { Destination, Navigation } from '@/navigation/menu'
import { usePreferences } from '@/stores/preferences'
import { AppSidebar } from './app-sidebar'
import { PageTabs } from './page-tabs'
import { ThemeSwitch } from './theme-switch'

type Workspace = { current: Destination; nav: Navigation; user: Account }
function Header({ current, nav, user }: Workspace) {
  const { isMobile, open } = useSidebar()
  const name = user.nickname || user.username
  return (
    <header className="flex h-16 shrink-0 items-center gap-3 px-4 sm:px-6">
      <SidebarTrigger
        aria-label={isMobile ? '打开导航' : open ? '收起侧栏' : '展开侧栏'}
      />
      <Separator
        orientation="vertical"
        className="data-[orientation=vertical]:h-4"
      />
      <Breadcrumb aria-label="面包屑" className="min-w-0">
        <BreadcrumbList className="flex-nowrap">
          {current.parents.map((parent) => (
            <Fragment key={parent.key}>
              <BreadcrumbItem className="hidden min-w-0 sm:inline-flex">
                <span className="truncate">{parent.title}</span>
              </BreadcrumbItem>
              <BreadcrumbSeparator className="hidden sm:block" />
            </Fragment>
          ))}
          <BreadcrumbItem className="min-w-0">
            <BreadcrumbPage className="truncate">
              {current.title}
            </BreadcrumbPage>
          </BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>
      <div className="ml-auto flex items-center gap-2">
        <ThemeSwitch />
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              className="rounded-full"
              aria-label="账户菜单"
            >
              <Avatar>
                <AvatarImage src={user.avatar || undefined} alt="" />
                <AvatarFallback>{name.slice(0, 1)}</AvatarFallback>
              </Avatar>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-56">
            <DropdownMenuLabel className="grid gap-0.5">
              <span className="truncate">{name}</span>
              <span className="truncate text-xs font-normal text-muted-foreground">
                {user.email || user.username}
              </span>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            {nav.byPath['/profile'] && (
              <DropdownMenuGroup>
                <DropdownMenuItem asChild>
                  <Link to="/profile">
                    <UserRound />
                    个人中心
                  </Link>
                </DropdownMenuItem>
              </DropdownMenuGroup>
            )}
            <SignOut menu />
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  )
}
export function AdminLayout({
  children,
  ...workspace
}: Workspace & { children: ReactNode }) {
  const collapsed = usePreferences((s) => s.sidebarCollapsed)
  const setCollapsed = usePreferences((s) => s.setSidebarCollapsed)
  return (
    <SidebarProvider
      open={!collapsed}
      onOpenChange={(open) => setCollapsed(!open)}
      className="h-svh overflow-hidden"
    >
      <AppSidebar current={workspace.current} items={workspace.nav.tree} />
      <SidebarInset className="min-w-0 overflow-hidden">
        <Header {...workspace} />
        <PageTabs current={workspace.current} nav={workspace.nav} />
        <div
          key={workspace.current.path}
          className="@container min-h-0 flex-1 overflow-auto p-4 sm:p-6"
        >
          {children}
        </div>
      </SidebarInset>
    </SidebarProvider>
  )
}
