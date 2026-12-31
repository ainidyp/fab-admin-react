import { queryOptions } from '@tanstack/react-query'
import { z } from 'zod/mini'
import { authenticated } from '@/lib/auth/request'
import { type Id, idSchema, pageOf } from '@/lib/http/schema'
import { paginationFields, searchText } from '@/utils/search'

export const scopesKey = ['data-scopes'] as const
export const scopeSearch = z.object({
  ...paginationFields,
  name: searchText,
  status: searchText,
})
const scope = z.object({ id: idSchema, name: z.string(), status: z.number() })
export type Scope = z.infer<typeof scope>
const scopes = pageOf(scope)
const assignedRules = z.object({
  rules: z._default(z.array(z.nullable(z.object({ id: idSchema }))), []),
})
export async function listScopes(
  params: z.infer<typeof scopeSearch>,
  signal: AbortSignal,
) {
  return scopes.parse(
    await authenticated('/sys/data-scopes', { params, signal }),
  )
}
export async function scopeRules(id: Id, signal: AbortSignal) {
  const { rules } = assignedRules.parse(
    await authenticated(`/sys/data-scopes/${id}/rules`, { signal }),
  )
  return rules.flatMap((rule) => (rule ? [rule.id] : []))
}
export const assignRules = (id: Id, ids: Id[]) =>
  authenticated(`/sys/data-scopes/${id}/rules`, {
    method: 'PUT',
    data: { rule_ids: ids },
  })
export type ScopeInput = Omit<Scope, 'id'>
export const createScope = (data: ScopeInput) =>
  authenticated('/sys/data-scopes', { method: 'POST', data })
export const updateScope = (id: Id, data: ScopeInput) =>
  authenticated(`/sys/data-scopes/${id}`, { method: 'PUT', data })
export const deleteScope = (id: Id) =>
  authenticated('/sys/data-scopes', { method: 'DELETE', data: { pks: [id] } })

const options = z.array(z.pick(scope, { id: true, name: true }))

export const scopeOptions = queryOptions({
  queryKey: [...scopesKey, 'options'],
  queryFn: async ({ signal }) =>
    options.parse(await authenticated('/sys/data-scopes/all', { signal })),
})
