import { authenticated } from '@/lib/auth/request'

export type Host = {
  cpu: {
    physical_num: number
    logical_num: number
    current_freq: number
    usage: number
  }
  mem: {
    total: number
    used: number
    free: number
    usage: number
  }
  sys: {
    name: string
    os: string
    ip: string
    arch: string
  }
  disk: {
    dir: string
    device: string
    type: string
    total: string
    free: string
    used: string
    usage: string
  }[]
  service: {
    name: string
    version: string
    startup: string
    elapsed: string
  }
}

export function getServerInfo(signal: AbortSignal) {
  return authenticated<Host>('/monitors/server', { signal })
}
