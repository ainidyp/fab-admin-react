import { queryOptions } from '@tanstack/react-query'
import { z } from 'zod/mini'
import { authenticated } from '@/lib/auth/request'
import { type Id, idSchema } from '@/lib/http/schema'
import { searchText } from '@/utils/search'

export const departmentsKey = ['departments'] as const

const departmentSchema = z.object({
  id: idSchema,
  name: z.string(),
  status: z.number(),
  parent_id: z.nullish(idSchema),
  leader: z.nullish(z.string()),
  phone: z.nullish(z.string()),
  email: z.nullish(z.string()),
  sort: z._default(z.number(), 0),
  get children(): z.ZodMiniOptional<
    z.ZodMiniNullable<z.ZodMiniArray<typeof departmentSchema>>
  > {
    return z.nullish(z.array(departmentSchema))
  },
})
const departmentsSchema = z.array(departmentSchema)
export type Department = z.infer<typeof departmentSchema>

export const deptSearch = z.object({
  name: searchText,
  leader: searchText,
  phone: searchText,
  status: searchText,
})
type DeptSearch = z.infer<typeof deptSearch>

export type DepartmentInput = Omit<Department, 'id' | 'children'>
export function createDepartment(data: DepartmentInput) {
  return authenticated('/sys/depts', { method: 'POST', data })
}
export function updateDepartment(id: Id, data: DepartmentInput) {
  return authenticated(`/sys/depts/${id}`, { method: 'PUT', data })
}
export function deleteDepartment(id: Id) {
  return authenticated(`/sys/depts/${id}`, { method: 'DELETE' })
}

export function departmentTree(filters: DeptSearch = {}) {
  return queryOptions({
    queryKey: [...departmentsKey, filters],
    // 部门树按当前授权返回。最后一个使用方离开后释放，下次进入页面重新读取。
    gcTime: 0,
    queryFn: async ({ signal }) =>
      departmentsSchema.parse(
        await authenticated('/sys/depts', { params: filters, signal }),
      ),
  })
}
