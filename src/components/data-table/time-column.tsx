import { displayTime } from '@/utils/date-time'

export const timeColumn = {
  size: 184,
  minSize: 170,
  cell: ({ getValue }: { getValue: () => string | null | undefined }) => {
    const value = getValue()
    return value ? (
      <time className="whitespace-nowrap tabular-nums" title={value}>
        {displayTime(value)}
      </time>
    ) : (
      '—'
    )
  },
}
