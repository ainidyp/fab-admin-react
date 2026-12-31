import { authenticated } from '@/lib/auth/request'
import { request } from '@/lib/http/client'

export const providers = ['Github', 'Google'] as const

export function authorizationUrl(source: string, binding: boolean) {
  return binding
    ? authenticated('/oauth2/me/binding', { params: { source } })
    : request(`/oauth2/${source.toLowerCase()}`)
}
