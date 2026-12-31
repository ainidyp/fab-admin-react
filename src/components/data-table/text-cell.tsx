import type { ReactNode } from 'react'
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover'

export function TextCell({
  value,
  children,
  description,
}: {
  value?: string | null
  children?: ReactNode
  description?: ReactNode
}) {
  if (!value) return '—'
  return (
    <Popover>
      <PopoverTrigger
        className="block max-w-full min-w-0 truncate text-left hover:underline focus-visible:underline"
        type="button"
        aria-label={`查看完整内容：${typeof children === 'string' ? children : value}`}
      >
        {children ?? value}
      </PopoverTrigger>
      <PopoverContent
        align="start"
        className="max-h-72 max-w-[calc(100vw-2rem)] overflow-auto wrap-anywhere whitespace-pre-wrap"
        aria-label="完整内容"
      >
        <div>{value}</div>
        {description && (
          <div className="mt-2 border-t pt-2 text-muted-foreground">
            {description}
          </div>
        )}
      </PopoverContent>
    </Popover>
  )
}
