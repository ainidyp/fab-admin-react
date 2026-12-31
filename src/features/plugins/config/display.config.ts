import type { Config } from '@/api/plugins/config'
export const groups: Record<string, string> = {
  EMAIL: '邮件',
  LOGIN: '登录',
  USER_SECURITY: '账号安全',
}
export const switches = new Set([
  'EMAIL_CONFIG_STATUS',
  'EMAIL_SSL',
  'LOGIN_CAPTCHA_ENABLED',
  'LOGIN_CONFIG_STATUS',
  'USER_PASSWORD_REQUIRE_SPECIAL_CHAR',
  'USER_SECURITY_CONFIG_STATUS',
])
export const secret = (key: string) =>
  /(?:password|secret|token|private_key|api_key)$/i.test(key)
export function display({ key, value }: Config) {
  if (secret(key)) return '••••••'
  if (switches.has(key)) {
    if (/^(true|1)$/i.test(value)) return '开启'
    if (/^(false|0)$/i.test(value)) return '关闭'
  }
  return value || '—'
}
