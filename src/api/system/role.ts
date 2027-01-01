import { queryOptions } from '@tanstack/react-query'
import { z } from 'zod/mini'
import { authenticated } from '@/lib/auth/request'
import { type Id, idSchema, pageOf, pageTotal } from '@/lib/http/schema'
import { paginationFields, searchText } from '@/utils/search'
import { flattenTree } from '@/utils/tree'

export const rolesKey = ['roles'] as const
export const roleListKey = [...rolesKey, 'list'] as const

const path = '/sys/roles'
const roleSchema = z.object({
  id: idSchema,
  name: z.string(),
  status: z.number(),
  is_filter_scopes: z._default(z.boolean(), true),
  remark: z.nullish(z.string()),
})
export type Role = z.infer<typeof roleSchema>

export const roleSearch = z.object({
  ...paginationFields,
  name: searchText,
  status: searchText,
})
const rolePage = pageOf(roleSchema)
export type RoleInput = Omit<Role, 'id'>
export function roleListParams({
  page = 1,
  size = 20,
  name,
  status,
}: z.infer<typeof roleSearch>) {
  return { page, size, name, status }
}

export function roleListOptions(params: ReturnType<typeof roleListParams>) {
  return queryOptions({
    queryKey: [...roleListKey, params],
    queryFn: async ({ signal }) =>
      rolePage.parse(await authenticated(path, { params, signal })),
    // 预取失败由页面展示并重试，挂载时不重复发送。
    retryOnMount: false,
  })
}

export const createRole = (data: RoleInput) =>
  authenticated(path, { method: 'POST', data })
export const updateRole = (id: Id, data: RoleInput) =>
  authenticated(`${path}/${id}`, { method: 'PUT', data })
export const deleteRole = (id: Id) =>
  authenticated(path, { method: 'DELETE', data: { pks: [id] } })
export const assignMenus = (role: Id, menu_ids: Id[]) =>
  authenticated(`${path}/${role}/menus`, { method: 'PUT', data: { menu_ids } })
export const assignScopes = (role: Id, scope_ids: Id[]) =>
  authenticated(`${path}/${role}/scopes`, {
    method: 'PUT',
    data: { scope_ids },
  })

const grant = z.object({
  id: idSchema,
  get children(): z.ZodMiniOptional<
    z.ZodMiniNullable<z.ZodMiniArray<typeof grant>>
  > {
    return z.nullish(z.array(grant))
  },
})
export async function getRoleMenuIds(role: Id, signal: AbortSignal) {
  const data = await authenticated(`${path}/${role}/menus`, { signal })
  if (data === null) return []
  const menus = z.array(grant).parse(data)
  return flattenTree(menus).map(({ node }) => node.id)
}
export async function getRoleScopes(role: Id, signal: AbortSignal) {
  return z
    .array(idSchema)
    .parse(await authenticated(`${path}/${role}/scopes`, { signal }))
}

const options = z.array(z.pick(roleSchema, { id: true, name: true }))

export const roleOptions = queryOptions({
  queryKey: [...rolesKey, 'options'],
  queryFn: async ({ signal }) =>
    options.parse(await authenticated(`${path}/all`, { signal })),
})

export const rolesTotal = queryOptions({
  queryKey: [...rolesKey, 'summary'],
  queryFn: async ({ signal }) =>
    pageTotal.parse(
      await authenticated(path, { params: { page: 1, size: 1 }, signal }),
    ).total,
})
