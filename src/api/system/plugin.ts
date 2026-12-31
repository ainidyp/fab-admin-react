import { authenticated } from '@/lib/auth/request'

export type PluginInfo = {
  plugin: {
    name: string
    summary: string
    version: string
    description?: string | null
    author?: string | null
    enable: string
    fba_version?: string | null
  }
}
export function listPlugins(signal: AbortSignal) {
  return authenticated<PluginInfo[]>('/sys/plugins', { signal })
}
export function pluginsChanged(signal: AbortSignal) {
  return authenticated<boolean>('/sys/plugins/changed', { signal })
}
export const installFromGit = (url: string) =>
  authenticated('/sys/plugins', {
    method: 'POST',
    result: 'message',
    params: { type: 'git', repo_url: url },
  })
export const installZip = (data: FormData) =>
  authenticated('/sys/plugins', {
    method: 'POST',
    result: 'message',
    params: { type: 'zip' },
    data,
  })
export const changeStatus = (name: string) =>
  authenticated(`/sys/plugins/${encodeURIComponent(name)}/status`, {
    method: 'PUT',
  })
export const uninstall = (name: string) =>
  authenticated(`/sys/plugins/${encodeURIComponent(name)}`, {
    method: 'DELETE',
    result: 'message',
  })
export const downloadPlugin = (name: string) =>
  authenticated(`/sys/plugins/${encodeURIComponent(name)}`, { result: 'blob' })
