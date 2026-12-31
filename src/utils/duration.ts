/// <reference lib="es2025.intl" />
const duration = new Intl.DurationFormat('zh-CN', { style: 'long' })
const unitPattern = /(\d+)\s*(day|hour|minute|second)s?\b/gi

// 监控返回的是英文时长文本，不把无单位数字当作秒。
export function formatDuration(text: string) {
  if (!text.trim() || text.replace(unitPattern, '').replace(/[,\s]/g, ''))
    return text
  const parts = [...text.matchAll(unitPattern)]
  if (!parts.length) return text
  const values = Object.fromEntries(
    parts.map(([, value, unit]) => [`${unit.toLowerCase()}s`, Number(value)]),
  )
  return duration.format(values) || '0 秒'
}

export function formatElapsed(ms: number) {
  return ms >= 1000
    ? `${Number((ms / 1000).toFixed(2))} s`
    : `${Number(ms.toFixed(1))} ms`
}
