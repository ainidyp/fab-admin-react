import { z } from 'zod/mini'

export const idSchema = z.union([z.int(), z.string().check(z.minLength(1))])
export type Id = z.infer<typeof idSchema>

// FBA 的分页响应字段，页面自己确定数据范围、查询键及刷新方式。
export const pageTotal = z.object({ total: z.number() })
export function pageOf<T>(item: z.ZodMiniType<T>) {
  return z.object({
    items: z.array(item),
    ...pageTotal.shape,
    total_pages: z.number(),
  })
}

export function responseErrorMessage(error: Error) {
  return error instanceof z.core.$ZodError
    ? '返回的数据格式不正确，请刷新重试'
    : error.message
}

export type Pagination = { page: number; size: number }
