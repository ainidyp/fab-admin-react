import { z } from 'zod/mini'
import { authenticated } from '@/lib/auth/request'

export const updateNickname = (nickname: string) =>
  authenticated('/sys/users/me/nickname', { method: 'PUT', data: { nickname } })
export async function updateAvatar(data: FormData) {
  const file = await authenticated('/sys/files/upload', {
    method: 'POST',
    data,
  })
  const result = z.object({ url: z.string() }).safeParse(file)
  if (!result.success) throw new Error('上传结果缺少图片地址')
  return authenticated('/sys/users/me/avatar', {
    method: 'PUT',
    data: { avatar: result.data.url },
  })
}
export const sendCaptcha = (recipients: string) =>
  authenticated('/emails/captcha', { method: 'POST', data: { recipients } })
export const updateEmail = (email: string, captcha: string) =>
  authenticated('/sys/users/me/email', {
    method: 'PUT',
    data: { email, captcha },
  })
export function getBindings(signal: AbortSignal) {
  return authenticated<string[]>('/oauth2/me/bindings', { signal })
}
export const unbind = (source: string) =>
  authenticated('/oauth2/me/unbinding', {
    method: 'DELETE',
    params: { source },
  })

export function changePassword(data: {
  old_password: string
  new_password: string
  confirm_password: string
}) {
  return authenticated('/sys/users/me/password', { method: 'PUT', data })
}
