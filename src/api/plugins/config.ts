import { z } from 'zod/mini'
import { authenticated } from '@/lib/auth/request'
import { type Id, idSchema, pageOf } from '@/lib/http/schema'
import { paginationFields, searchText } from '@/utils/search'

const config = z.object({
  id: idSchema,
  name: z.string(),
  key: z.string(),
  value: z.string(),
  type: z.nullish(z.string()),
  is_frontend: z.boolean(),
  remark: z.nullish(z.string()),
})
export type Config = z.infer<typeof config>

export const configSearch = z.object({
  ...paginationFields,
  name: searchText,
  type: searchText,
})
const response = pageOf(config)
export async function listConfigs(
  params: z.infer<typeof configSearch>,
  signal: AbortSignal,
) {
  return response.parse(await authenticated('/sys/configs', { params, signal }))
}
export type ConfigInput = Omit<Config, 'id'>
export const createConfig = (data: ConfigInput) =>
  authenticated('/sys/configs', { method: 'POST', data })
export const updateConfig = (id: Id, data: ConfigInput) =>
  authenticated(`/sys/configs/${id}`, { method: 'PUT', data })
export const deleteConfig = (id: Id) =>
  authenticated('/sys/configs', { method: 'DELETE', data: [id] })
