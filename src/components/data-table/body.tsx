import { type ReactNode, useLayoutEffect, useRef } from 'react'
import { QueryError } from '@/components/query-error'
import { Skeleton } from '@/components/ui/skeleton'
import { TableBody, TableCell, TableRow } from '@/components/ui/table'

type BodyProps = {
  headers: ReadonlyArray<{ column: { id: string } }>
  selectable?: boolean
  pending: boolean
  paused: boolean
  error: Error | null
  onRetry: () => void
  emptyText?: string
  children: ReactNode[]
}

export function DataTableBody({
  headers,
  selectable,
  pending,
  paused,
  error,
  onRetry,
  emptyText = '暂无数据',
  children,
}: BodyProps) {
  const body = useRef<HTMLTableSectionElement>(null)
  const colSpan = headers.length + (selectable ? 1 : 0)
  const hasRows = children.length > 0

  // 只为占位行记录尺寸。列宽由浏览器根据表头和真实内容共同计算。
  useLayoutEffect(() => {
    const element = body.current
    if (!element || pending || error || !hasRows) return
    const observer = new ResizeObserver((entries) => {
      for (const { target } of entries) {
        if (target instanceof HTMLTableCellElement) {
          const id = target.dataset.columnId
          element.style.setProperty(
            id ? `--col-${id}` : '--selection-width',
            `${target.getBoundingClientRect().width}px`,
          )
        } else {
          element.style.setProperty(
            '--rows-height',
            `${element.getBoundingClientRect().height}px`,
          )
        }
      }
    })
    observer.observe(element)
    const titles = element.closest('table')?.tHead?.rows[0]
    if (titles && titles.cells.length === colSpan) {
      for (const cell of titles.cells) observer.observe(cell)
    }
    return () => observer.disconnect()
  }, [pending, error, hasRows, colSpan])

  return (
    <TableBody ref={body} aria-busy={pending}>
      {(error || paused || (!hasRows && !pending)) && (
        <TableRow>
          <TableCell className="table-message" colSpan={colSpan}>
            <div className="sticky left-0 w-[calc(100cqi-1rem)] text-center text-muted-foreground">
              {error ? (
                <QueryError error={error} onRetry={onRetry} />
              ) : (
                <p role="status" className="py-6">
                  {paused ? '网络已断开，恢复连接后将自动重试' : emptyText}
                </p>
              )}
            </div>
          </TableCell>
        </TableRow>
      )}
      {pending && !paused ? (
        <TableRow aria-hidden="true" className="h-[var(--rows-height,12rem)]">
          {selectable && (
            <TableCell style={{ width: 'var(--selection-width)' }}>
              <Skeleton className="mx-auto size-4" />
            </TableCell>
          )}
          {headers.map(({ column }) => (
            <TableCell
              key={column.id}
              className="relative"
              style={{ width: `var(--col-${column.id})` }}
            >
              <Skeleton className="table-placeholder" />
            </TableCell>
          ))}
        </TableRow>
      ) : (
        children
      )}
    </TableBody>
  )
}
