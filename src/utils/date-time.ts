// 保留接口给出的当地日期和时刻，不转换到浏览器时区。
export function displayTime(value?: string | null) {
  return (
    value?.replace(
      /^(\d{4}-\d{2}-\d{2})[T ](\d{2}:\d{2}:\d{2})(?:\.\d+)?(?:Z|[+-]\d{2}:?\d{2})?$/,
      '$1 $2',
    ) || '—'
  )
}
