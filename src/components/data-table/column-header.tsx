import type {
  Column,
  ColumnDef_ColumnSizing,
  Header_ColumnResizing,
  RowData,
  Table_ColumnSizing,
  TableFeatures,
} from '@tanstack/react-table'
import { cn } from 'cn'
import { ArrowDown, ArrowUp, ChevronsUpDown } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Separator } from '@/components/ui/separator'
import { TableHead } from '@/components/ui/table'

type Leaf = Column<TableFeatures, RowData>
type ColumnHeaderProps = {
  header: Header_ColumnResizing & {
    table: Table_ColumnSizing
    column: Pick<
      Leaf,
      | 'id'
      | 'getIsPinned'
      | 'getSize'
      | 'getCanResize'
      | 'getIsResizing'
      | 'resetSize'
    > &
      Partial<
        Pick<Leaf, 'getIsSorted' | 'getCanSort' | 'getToggleSortingHandler'>
      > & { columnDef: ColumnDef_ColumnSizing & { header?: unknown } }
  }
  className?: string
  pageOnly?: boolean
}
export function DataTableColumnHeader({
  header,
  className,
  pageOnly = true,
}: ColumnHeaderProps) {
  const { column, table } = header
  const title = String(column.columnDef.header)
  const width = column.getSize()
  if (column.getIsPinned() === 'end')
    return (
      <TableHead
        data-column-id={column.id}
        className="sticky-end w-px text-right"
      >
        {title}
      </TableHead>
    )
  const sized = width !== column.columnDef.size
  const sort = column.getIsSorted?.()
  const SortIcon =
    sort === 'desc' ? ArrowDown : sort === 'asc' ? ArrowUp : ChevronsUpDown
  const resize = header.getResizeHandler()
  return (
    <TableHead
      data-column-id={column.id}
      className={cn('relative', className)}
      style={{ width, minWidth: sized ? width : column.columnDef.minSize }}
      aria-sort={
        sort ? (sort === 'asc' ? 'ascending' : 'descending') : undefined
      }
    >
      {column.getCanSort?.() ? (
        <Button
          type="button"
          size="sm"
          variant="ghost"
          className="-ml-1 gap-1 has-[>svg]:px-1"
          aria-label={`按${title}${pageOnly ? '对本页排序' : '排序'}`}
          title={pageOnly ? '本页排序' : '排序'}
          onClick={column.getToggleSortingHandler?.()}
        >
          {title}
          <SortIcon className="size-3.5 text-muted-foreground" />
        </Button>
      ) : (
        title
      )}
      {column.getCanResize() && (
        <Separator
          decorative={false}
          orientation="vertical"
          tabIndex={0}
          className="absolute inset-y-0 right-0 flex cursor-col-resize touch-none items-center justify-center bg-transparent outline-offset-[-3px] select-none after:h-5 after:w-px after:rounded-full hover:after:bg-muted-foreground/60 focus-visible:after:bg-primary data-[orientation=vertical]:w-2.5 data-[resizing]:after:bg-primary"
          aria-label={`调整${title}列宽`}
          aria-valuemin={column.columnDef.minSize}
          aria-valuemax={column.columnDef.maxSize}
          aria-valuenow={Math.round(width)}
          data-resizing={column.getIsResizing() || undefined}
          onMouseDown={(event) => {
            if (event.button === 0) resize(event)
          }}
          onTouchStart={resize}
          onDoubleClick={() => column.resetSize()}
          onKeyDown={(event) => {
            if (event.key === 'Home') {
              event.preventDefault()
              column.resetSize()
              return
            }
            if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return
            event.preventDefault()
            const delta = event.key === 'ArrowRight' ? 16 : -16
            table.setColumnSizing((previous) => ({
              ...previous,
              [column.id]: width + delta,
            }))
          }}
        />
      )}
    </TableHead>
  )
}
