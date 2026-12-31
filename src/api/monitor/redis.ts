import { authenticated } from '@/lib/auth/request'

export type RedisReport = {
  info: {
    redis_version: string
    redis_mode: string
    role: string
    tcp_port: string
    uptime: string
    connected_clients: string
    keys_num: string
    used_memory_human: string
    instantaneous_ops_per_sec: string
    total_commands_processed: string
    rejected_connections: string
  }
  stats: { name: string; value: string }[]
}

export function getRedisReport(signal: AbortSignal) {
  return authenticated<RedisReport>('/monitors/redis', { signal })
}
