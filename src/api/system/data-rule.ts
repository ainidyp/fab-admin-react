import { queryOptions } from '@tanstack/react-query'
import { z } from 'zod/mini'
import { authenticated } from '@/lib/auth/request'
import { type Id, idSchema, pageOf } from '@/lib/http/schema'
import { paginationFields, searchText } from '@/utils/search'

export const rulesKey = ['data-rules'] as const
const ruleSchema = z.object({
  id: idSchema,
  name: z.string(),
  model: z.string(),
  column: z.string(),
  operator: z.number(),
  expression: z.number(),
  value: z.string(),
})
export type Rule = z.infer<typeof ruleSchema>
const descriptors = z.array(
  z.object({ key: z.string(), comment: z.nullish(z.string()) }),
)
export type Descriptor = z.infer<typeof descriptors>[number]
export const ruleSearch = z.object({ ...paginationFields, name: searchText })
const page = pageOf(ruleSchema)
export async function listRules(
  params: z.infer<typeof ruleSearch>,
  signal: AbortSignal,
) {
  return page.parse(await authenticated('/sys/data-rules', { params, signal }))
}
const models = z.array(z.string())
export async function ruleModels(signal: AbortSignal) {
  return models.parse(await authenticated('/sys/data-rules/models', { signal }))
}
export async function modelColumns(model: string, signal: AbortSignal) {
  return descriptors.parse(
    await authenticated(
      `/sys/data-rules/models/${encodeURIComponent(model)}/columns`,
      { signal },
    ),
  )
}
export type RuleInput = Omit<Rule, 'id'>
export const createRule = (data: RuleInput) =>
  authenticated('/sys/data-rules', { method: 'POST', data })
export const updateRule = (id: Id, data: RuleInput) =>
  authenticated(`/sys/data-rules/${id}`, { method: 'PUT', data })
export const deleteRule = (id: Id) =>
  authenticated('/sys/data-rules', { method: 'DELETE', data: { pks: [id] } })

const options = z.array(z.pick(ruleSchema, { id: true, name: true }))

export const templateVariables = queryOptions({
  queryKey: ['rule-template-variables'],
  queryFn: async ({ signal }) =>
    descriptors.parse(
      await authenticated('/sys/data-rules/value-template-variables', {
        signal,
      }),
    ),
})

export const ruleOptions = queryOptions({
  queryKey: [...rulesKey, 'options'],
  queryFn: async ({ signal }) =>
    options.parse(await authenticated('/sys/data-rules/all', { signal })),
})
