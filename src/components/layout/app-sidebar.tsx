import { Link } from '@tanstack/react-router'
import { ArrowUpRight, ChevronRight } from 'lucide-react'
import { useLayoutEffect, useState } from 'react'
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '@/components/ui/collapsible'
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover'
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  useSidebar,
} from '@/components/ui/sidebar'
import { appTitle } from '@/config/config.env'
import { menuIcon } from '@/navigation/icons'
import { type Destination, type NavItem, target } from '@/navigation/menu'

export function AppSidebar({
  items,
  current,
}: {
  items: NavItem[]
  current: Destination
}) {
  const { open, isMobile, setOpenMobile } = useSidebar()
  useLayoutEffect(() => {
    if (!isMobile) setOpenMobile(false)
  }, [isMobile, setOpenMobile])
  const compact = !open && !isMobile
  const [flyout, setFlyout] = useState<string>()
  const [expanded, setExpanded] = useState(
    () => new Set(current.parents.map((p) => p.key)),
  )
  useLayoutEffect(() => {
    setExpanded((prev) =>
      current.parents.every((p) => prev.has(p.key))
        ? prev
        : new Set([...prev, ...current.parents.map((p) => p.key)]),
    )
    setFlyout(undefined)
  }, [current])
  function select() {
    setOpenMobile(false)
    setFlyout(undefined)
  }
  function entry(item: NavItem, top = false): React.ReactNode {
    const Icon = menuIcon(item.icon, item.kind === 'folder')
    const label = (
      <>
        <Icon />
        <span>{item.title}</span>
      </>
    )
    const props = { 'aria-label': item.title, tooltip: item.title }
    if (item.kind === 'folder') {
      if (top && compact)
        return (
          <SidebarMenuItem key={item.key}>
            <Popover
              open={flyout === item.key}
              onOpenChange={(next) => setFlyout(next ? item.key : undefined)}
            >
              <PopoverTrigger asChild>
                <SidebarMenuButton {...props}>{label}</SidebarMenuButton>
              </PopoverTrigger>
              <PopoverContent
                side="right"
                align="start"
                aria-label={item.title}
                className="max-h-(--radix-popover-content-available-height) w-56 overflow-auto p-2"
              >
                <p className="px-2 py-1.5 text-sm font-medium">{item.title}</p>
                <SidebarMenu>
                  {item.children.map((child) => entry(child))}
                </SidebarMenu>
              </PopoverContent>
            </Popover>
          </SidebarMenuItem>
        )
      return (
        <Collapsible
          key={item.key}
          asChild
          open={expanded.has(item.key)}
          onOpenChange={(next) =>
            setExpanded((prev) => {
              const keys = new Set(prev)
              if (next) keys.add(item.key)
              else keys.delete(item.key)
              return keys
            })
          }
        >
          <SidebarMenuItem>
            <CollapsibleTrigger asChild>
              <SidebarMenuButton {...props} className="group/folder">
                {label}
                <ChevronRight className="ml-auto transition-transform group-aria-expanded/folder:rotate-90" />
              </SidebarMenuButton>
            </CollapsibleTrigger>
            <CollapsibleContent>
              <SidebarMenuSub>
                {item.children.map((child) => entry(child))}
              </SidebarMenuSub>
            </CollapsibleContent>
          </SidebarMenuItem>
        </Collapsible>
      )
    }
    if (item.kind === 'unavailable')
      return (
        <SidebarMenuItem key={item.key}>
          <SidebarMenuButton
            disabled
            aria-label={`${item.title}（页面未配置）`}
          >
            {label}
          </SidebarMenuButton>
        </SidebarMenuItem>
      )
    if (item.kind === 'link')
      return (
        <SidebarMenuItem key={item.key}>
          <SidebarMenuButton asChild {...props}>
            <a
              href={item.url}
              rel="noreferrer"
              target="_blank"
              onClick={select}
            >
              {label}
              <ArrowUpRight className="ml-auto" />
            </a>
          </SidebarMenuButton>
        </SidebarMenuItem>
      )
    const active = current.path === item.path
    return (
      <SidebarMenuItem key={item.key} ref={active ? reveal : undefined}>
        <SidebarMenuButton asChild isActive={active} {...props}>
          <Link {...target(item)} onClick={select}>
            {label}
          </Link>
        </SidebarMenuButton>
      </SidebarMenuItem>
    )
  }
  return (
    <Sidebar variant="inset" collapsible="icon">
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton size="lg" asChild>
              <div>
                <img className="size-7 shrink-0" alt="" src="/favicon.svg" />
                <span className="font-semibold">{appTitle}</span>
              </div>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup>
          <nav aria-label="主导航">
            <SidebarMenu>{items.map((item) => entry(item, true))}</SidebarMenu>
          </nav>
        </SidebarGroup>
      </SidebarContent>
    </Sidebar>
  )
}
function reveal(node: HTMLLIElement | null) {
  if (!node) return
  const frame = requestAnimationFrame(() =>
    node.scrollIntoView({ block: 'nearest' }),
  )
  return () => cancelAnimationFrame(frame)
}
