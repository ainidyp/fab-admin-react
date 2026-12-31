import { z } from 'zod/mini'
import { authenticated } from '@/lib/auth/request'
import { type Id, idSchema, pageOf } from '@/lib/http/schema'
import { paginationFields, searchText } from '@/utils/search'

const notice = z.object({
  id: idSchema,
  title: z.string(),
  type: z.number(),
  status: z.number(),
  content: z.string(),
  created_time: z.string(),
})
export type Notice = z.infer<typeof notice>

export const noticeSearch = z.object({
  ...paginationFields,
  title: searchText,
  type: searchText,
  status: searchText,
})
const response = pageOf(notice)
export async function listNotices(
  params: z.infer<typeof noticeSearch>,
  signal: AbortSignal,
) {
  return response.parse(await authenticated('/sys/notices', { params, signal }))
}
export type NoticeInput = Omit<Notice, 'id' | 'created_time'>
export const createNotice = (data: NoticeInput) =>
  authenticated('/sys/notices', { method: 'POST', data })
export const updateNotice = (id: Id, data: NoticeInput) =>
  authenticated(`/sys/notices/${id}`, { method: 'PUT', data })
export const deleteNotice = (id: Id) =>
  authenticated('/sys/notices', { method: 'DELETE', data: { pks: [id] } })
