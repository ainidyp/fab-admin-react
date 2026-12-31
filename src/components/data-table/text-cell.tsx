import type { ReactNode } from 'react'
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover'

export function TextCell({
  value,
  children,
}: {
  value?: string | null
  children?: ReactNode
}) {
  if (!value) return '—'
  return (
    <Popover>
      <PopoverTrigger
        className="block max-w-full truncate text-left hover:underline focus-visible:underline"
        type="button"
        aria-label={`查看完整内容：${value}`}
      >
        {children ?? value}
      </PopoverTrigger>
      <PopoverContent
        align="start"
        className="max-h-72 max-w-[calc(100vw-2rem)] overflow-auto wrap-anywhere whitespace-pre-wrap"
        aria-label="完整内容"
      >
        {value}
      </PopoverContent>
    </Popover>
  )
}
