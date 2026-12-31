import { queryOptions } from '@tanstack/react-query'
import { z } from 'zod/mini'
import { authenticated } from '@/lib/auth/request'
import { type Id, idSchema } from '@/lib/http/schema'
import { searchText } from '@/utils/search'

export const menusKey = ['menus'] as const

const text = z.nullish(z.string())
const flag = z.number()

const menu = z.object({
  id: idSchema,
  title: z.string(),
  name: z.string(),
  parent_id: z.nullish(idSchema),
  path: text,
  icon: text,
  component: text,
  link: text,
  perms: text,
  remark: text,
  status: flag,
  display: flag,
  cache: flag,
  sort: z._default(z.number(), 0),
  type: flag,
  get children(): z.ZodMiniOptional<
    z.ZodMiniNullable<z.ZodMiniArray<typeof menu>>
  > {
    return z.nullish(z.array(menu))
  },
})
export const menuTree = z.array(menu)
export type MenuItem = z.infer<typeof menu>

export const menuSearch = z.object({ title: searchText, status: searchText })

export type MenuInput = Omit<MenuItem, 'id' | 'children'>
export const createMenu = (data: MenuInput) =>
  authenticated('/sys/menus', { method: 'POST', data })
export const updateMenu = (id: Id, data: MenuInput) =>
  authenticated(`/sys/menus/${id}`, { method: 'PUT', data })
export const deleteMenu = (id: Id) =>
  authenticated(`/sys/menus/${id}`, { method: 'DELETE' })

export function systemMenus(filters: z.infer<typeof menuSearch> = {}) {
  return queryOptions({
    queryKey: [...menusKey, filters],
    queryFn: async ({ signal }) =>
      menuTree.parse(
        await authenticated('/sys/menus', { params: filters, signal }),
      ),
  })
}
