import { z } from 'zod/mini'
import { authenticated } from '@/lib/auth/request'
import { type Id, idSchema, type Pagination, pageOf } from '@/lib/http/schema'

const dict = z.object({
  id: idSchema,
  name: z.string(),
  code: z.string(),
  remark: z.nullish(z.string()),
})
const item = z.object({
  id: idSchema,
  label: z.string(),
  value: z.string(),
  color: z.nullish(z.string()),
  sort: z.number(),
  status: z.number(),
  remark: z.nullish(z.string()),
})

export type DictionaryType = z.infer<typeof dict>
export type DictionaryItem = z.infer<typeof item>
type TypeSearch = Pagination & { name?: string; code?: string }
type ItemSearch = Pagination & {
  type_id: Id
  label?: string
  value?: string
  status?: string
}
const typeList = pageOf(dict)
const itemList = pageOf(item)
const title = z.pick(dict, { name: true })
export async function listTypes(params: TypeSearch, signal: AbortSignal) {
  return typeList.parse(
    await authenticated('/sys/dict-types', { params, signal }),
  )
}
export async function dictionaryTitle(id: Id, signal: AbortSignal) {
  return title.parse(await authenticated(`/sys/dict-types/${id}`, { signal }))
    .name
}
export async function listItems(params: ItemSearch, signal: AbortSignal) {
  return itemList.parse(
    await authenticated('/sys/dict-datas', { params, signal }),
  )
}
export type TypeInput = Omit<DictionaryType, 'id'>
export type ItemInput = Omit<DictionaryItem, 'id'> & { type_id: Id }
export const createType = (data: TypeInput) =>
  authenticated('/sys/dict-types', { method: 'POST', data })
export const updateType = (id: Id, data: TypeInput) =>
  authenticated(`/sys/dict-types/${id}`, { method: 'PUT', data })
export const deleteType = (id: Id) =>
  authenticated('/sys/dict-types', { method: 'DELETE', data: { pks: [id] } })
export const createItem = (data: ItemInput) =>
  authenticated('/sys/dict-datas', { method: 'POST', data })
export const updateItem = (id: Id, data: ItemInput) =>
  authenticated(`/sys/dict-datas/${id}`, { method: 'PUT', data })
export const deleteItem = (id: Id) =>
  authenticated('/sys/dict-datas', { method: 'DELETE', data: { pks: [id] } })
