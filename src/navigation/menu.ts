import { z } from 'zod/mini'
import { idSchema } from '@/lib/http/schema'

// 仅登记本地可执行的页面。目录、排序、显示状态和授权关系来自当前用户菜单。
const pages = [
  {
    path: '/workspace',
    title: '工作台',
    component: '/dashboard/workspace/index',
  },
  {
    path: '/analytics',
    title: '数据概览',
    component: '/dashboard/analytics/index',
  },
  { path: '/system/dept', title: '部门管理', component: '/system/dept/index' },
  { path: '/system/user', title: '用户管理', component: '/system/user/index' },
  { path: '/system/role', title: '角色管理', component: '/system/role/index' },
  { path: '/system/menu', title: '菜单管理', component: '/system/menu/index' },
  {
    path: '/system/data-rule',
    title: '数据规则',
    component: '/system/data-permission/rule/index',
  },
  {
    path: '/system/data-scope',
    title: '数据范围',
    component: '/system/data-permission/scope/index',
  },
  {
    path: '/plugins/config',
    title: '参数配置',
    component: '/plugins/config/views/index',
  },
  {
    path: '/plugins/dict',
    title: '数据字典',
    component: '/plugins/dict/views/index',
  },
  {
    path: '/plugins/notice',
    title: '通知公告',
    component: '/plugins/notice/views/index',
  },
  {
    path: '/system/plugin',
    requiresAdmin: true,
    title: '插件管理',
    component: '/system/plugin/index',
  },
  {
    path: '/scheduler/manage',
    title: '定时任务',
    component: '/scheduler/manage/index',
  },
  {
    path: '/scheduler/record',
    title: '执行记录',
    component: '/scheduler/record/index',
  },
  { path: '/log/login', title: '登录日志', component: '/log/login/index' },
  { path: '/log/opera', title: '操作日志', component: '/log/opera/index' },
  {
    path: '/log/online',
    requiresAdmin: true,
    title: '在线用户',
    component: '/monitor/online/index',
  },
  {
    path: '/monitor/redis',
    title: 'Redis 监控',
    component: '/monitor/redis/index',
  },
  {
    path: '/monitor/server',
    requiresAdmin: true,
    title: '服务监控',
    component: '/monitor/server/index',
  },
  { path: '/profile', title: '个人中心', component: '/_core/profile/index' },
] as const

export const findPage = (path: unknown) =>
  pages.find((page) => page.path === path)

const directoryNames = new Map([
  ['page.dashboard.title', '概览'],
  ['page.menu.system', '系统管理'],
  ['page.menu.sysDataPermission', '数据权限'],
  ['page.menu.scheduler', '任务调度'],
  ['page.menu.log', '日志管理'],
  ['page.menu.monitor', '系统监控'],
])

export function resolveMenuTitle(title: string, path?: string | null) {
  const label = directoryNames.get(title)
  if (label) return label
  if (!title || title.startsWith('page.') || title.endsWith('.menu'))
    return findPage(path)?.title ?? title
  return title
}

const menu = z.object({
  id: idSchema,
  type: z.number(),
  path: z.nullish(z.string()),
  component: z.nullish(z.string()),
  meta: z.object({
    title: z.string(),
    icon: z.nullish(z.string()),
    hideInMenu: z.optional(z.boolean()),
    menuVisibleWithForbidden: z.optional(z.boolean()),
    link: z.nullish(z.string()),
    iframeSrc: z.nullish(z.string()),
  }),
  get children(): z.ZodMiniOptional<z.ZodMiniArray<typeof menu>> {
    return z.optional(z.array(menu))
  },
})
type Menu = z.infer<typeof menu>
type Item = { key: string; title: string; icon?: string | null }
type LocalPath = (typeof pages)[number]['path']
export type Page = Item & { kind: 'page'; path: LocalPath; parents: Item[] }
type Frame = Item & {
  kind: 'frame'
  path: `/embed/${string}`
  id: string
  url: string
  parents: Item[]
}
export type Destination = Page | Frame
type External = Item & { kind: 'link'; url: string }
export type NavItem =
  | Destination
  | External
  | (Item & { kind: 'unavailable' })
  | (Item & { kind: 'folder'; children: NavItem[] })

export function target(page: Destination) {
  return page.kind === 'frame'
    ? { to: '/embed/$id' as const, params: { id: page.id } }
    : { to: page.path }
}

export function landingTarget({ landing }: Navigation) {
  return landing ? target(landing) : { to: '/workspace' as const }
}

export function readNavigation(data: unknown, superuser = false) {
  const menus = z.array(z.nullable(menu)).parse(data)
  const byPath: Record<string, Destination | undefined> = {}
  const visible: Page[] = []

  function branch(
    nodes: (Menu | null)[],
    parents: Item[],
    hidden: boolean,
  ): NavItem[] {
    const entries: NavItem[] = []
    for (const node of nodes) {
      if (!node || node.type === 2 || node.meta.menuVisibleWithForbidden)
        continue
      const { path, component, meta } = node
      const title = resolveMenuTitle(meta.title, path)
      const item = {
        key: String(node.id),
        title,
        icon: meta.icon,
      }
      const show = !hidden && !meta.hideInMenu

      if (node.type === 0) {
        const children = branch(node.children ?? [], [...parents, item], !show)
        if (show && children.length)
          entries.push({ ...item, kind: 'folder', children })
        continue
      }
      if (node.type === 4) {
        if (!show) continue
        const parsed = z.httpUrl().safeParse(meta.link)
        if (parsed.success) {
          entries.push({ ...item, kind: 'link', url: parsed.data })
        } else entries.push({ ...item, kind: 'unavailable' })
        continue
      }
      if (node.type === 3) {
        const parsed = z.httpUrl().safeParse(meta.iframeSrc)
        const id = item.key
        if (parsed.success && /^\d+$/.test(id)) {
          const frame: Frame = {
            ...item,
            kind: 'frame',
            path: `/embed/${id}`,
            id,
            url: parsed.data,
            parents,
          }
          byPath[frame.path] ??= frame
          if (show) entries.push(frame)
        } else if (show) entries.push({ ...item, kind: 'unavailable' })
        continue
      }
      const registered = node.type === 1 ? findPage(path) : undefined
      if (!registered || registered.component !== component) {
        if (show) entries.push({ ...item, kind: 'unavailable' })
        continue
      }
      if (
        'requiresAdmin' in registered &&
        registered.requiresAdmin &&
        !superuser
      )
        continue
      const page: Page = {
        ...item,
        kind: 'page',
        path: registered.path,
        parents,
      }
      byPath[page.path] ??= page
      if (show) {
        visible.push(page)
        entries.push(page)
      }
    }
    return entries
  }

  const tree = branch(menus, [], false)
  const allowed = Object.values(byPath)
  const landing =
    visible.find((item) => item.path === '/workspace') ??
    visible[0] ??
    allowed.find((item) => item?.kind === 'page') ??
    allowed[0]
  return {
    tree,
    byPath,
    visible,
    landing,
  }
}
export type Navigation = ReturnType<typeof readNavigation>
