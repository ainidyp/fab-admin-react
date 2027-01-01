import { queryOptions } from '@tanstack/react-query'
import { z } from 'zod/mini'
import { authenticated } from '@/lib/auth/request'
import { type Id, idSchema, pageOf, pageTotal } from '@/lib/http/schema'
import { paginationFields, searchText } from '@/utils/search'

export const usersKey = ['users'] as const
export const userListKey = [...usersKey, 'list'] as const

const relation = z.object({ id: idSchema, name: z.string() })
export const userSchema = z.object({
  id: idSchema,
  username: z.string(),
  nickname: z.string(),
  email: z.nullish(z.string()),
  phone: z.nullish(z.string()),
  avatar: z.nullish(z.string()),
  dept_id: z.nullish(idSchema),
  dept: z.nullish(relation),
  roles: z.array(relation),
  status: z.number(),
  is_staff: z.boolean(),
  is_superuser: z.boolean(),
  is_multi_login: z.boolean(),
  join_time: z.string(),
  last_login_time: z.nullish(z.string()),
})
export type User = z.infer<typeof userSchema>

export const userSearch = z.object({
  ...paginationFields,
  username: searchText,
  phone: searchText,
  dept: searchText,
  status: searchText,
})

type UserFields = {
  username: string
  phone: string | null
  email: string | null
  role_ids: Id[]
}
export type CreateUserInput = UserFields & {
  password: string
  nickname: string | null
  dept_id: Id
}
export type UpdateUserInput = UserFields & {
  nickname: string
  avatar: string | null
  dept_id: Id | null
}
const path = '/sys/users'
const userPage = pageOf(userSchema)
export function userListParams({
  page = 1,
  size = 20,
  username,
  phone,
  dept,
  status,
}: z.infer<typeof userSearch>) {
  return { page, size, username, phone, dept, status }
}

export function userListOptions(params: ReturnType<typeof userListParams>) {
  return queryOptions({
    queryKey: [...userListKey, params],
    queryFn: async ({ signal }) =>
      userPage.parse(await authenticated(path, { params, signal })),
    // 预取失败由页面展示并重试，挂载时不重复发送。
    retryOnMount: false,
  })
}

export function createUser(input: CreateUserInput) {
  return authenticated(path, { method: 'POST', data: input })
}
export function updateUser(id: Id, input: UpdateUserInput) {
  return authenticated(`${path}/${id}`, { method: 'PUT', data: input })
}
export function deleteUser(id: Id) {
  return authenticated(`${path}/${id}`, { method: 'DELETE' })
}
export function resetPassword(id: Id, password: string) {
  return authenticated(`${path}/${id}/password`, {
    method: 'PUT',
    data: { password },
  })
}
export function togglePermission(
  id: Id,
  type: 'status' | 'staff' | 'superuser' | 'multi_login',
) {
  return authenticated(`${path}/${id}/permissions`, {
    method: 'PUT',
    params: { type },
  })
}

export const usersTotal = queryOptions({
  queryKey: [...usersKey, 'summary'],
  queryFn: async ({ signal }) =>
    pageTotal.parse(
      await authenticated(path, { params: { page: 1, size: 1 }, signal }),
    ).total,
})
