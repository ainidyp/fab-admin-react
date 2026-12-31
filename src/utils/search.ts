import { z } from 'zod/mini'

// 供路由组合的 URL 字段，未输入的条件不参与查询。
export const searchText = z.optional(z.coerce.string())
export const paginationFields = {
  page: z.optional(z.coerce.number().check(z.int(), z.positive())),
  size: z.optional(z.coerce.number().check(z.int(), z.positive(), z.lte(200))),
}

export function textValue(form: FormData, field: string) {
  return String(form.get(field) ?? '').trim() || undefined
}
