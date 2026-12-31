import { toast } from 'sonner'
import { authorizationUrl } from '@/api/auth/oauth'
import { sessionMarker } from '@/lib/auth/session'

const pending = 'fba-admin.oauth'
export async function authorize(source: string, binding = false) {
  const marker = sessionMarker()
  try {
    const href = await authorizationUrl(source, binding)
    if (marker !== sessionMarker()) return
    if (typeof href !== 'string') throw new Error('授权链接无效')
    const url = new URL(href)
    if (url.protocol !== 'https:' || !url.searchParams.get('client_id'))
      throw new Error('第三方登录尚未配置')
    if (!binding) sessionStorage.setItem(pending, source)
    window.location.assign(url)
  } catch (error) {
    if (marker !== sessionMarker()) return
    toast.error(error instanceof Error ? error.message : '获取授权链接失败')
  }
}

export function consumeCallback() {
  if (location.pathname !== '/oauth2/callback') return
  const params = new URLSearchParams(location.search)
  const token = params.get('access_token')
  const expected = sessionStorage.getItem(pending)
  sessionStorage.removeItem(pending)
  history.replaceState(null, '', '/login')
  if (!token || !expected) toast.error('第三方登录未完成，请从当前站点重新登录')
  if (token && expected)
    return { token, id: params.get('session_uuid') ?? undefined }
}
