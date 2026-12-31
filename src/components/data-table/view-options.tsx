import { KeyboardSensor, PointerSensor } from '@dnd-kit/dom'
import { move } from '@dnd-kit/helpers'
import { DragDropProvider } from '@dnd-kit/react'
import { useSortable } from '@dnd-kit/react/sortable'
import type {
  Column_ColumnVisibility,
  RowData,
  Table,
  TableFeatures,
} from '@tanstack/react-table'
import { GripVertical, Pin, RotateCcw, Settings2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import {
  Popover,
  PopoverContent,
  PopoverHeader,
  PopoverTitle,
  PopoverTrigger,
} from '@/components/ui/popover'
import { Separator } from '@/components/ui/separator'

type ViewColumn = Column_ColumnVisibility & {
  id: string
  columnDef: { header?: unknown }
}
type ViewOptions = Pick<
  Table<TableFeatures, RowData>,
  | 'setColumnOrder'
  | 'resetColumnOrder'
  | 'resetColumnSizing'
  | 'resetColumnVisibility'
> & {
  getPinnedLeafColumns: (position: 'start' | 'end' | 'center') => ViewColumn[]
}

const sensors = [PointerSensor, KeyboardSensor]
function ColumnOption({
  column,
  index,
}: {
  column: ViewColumn
  index: number
}) {
  const { ref, handleRef, isDragSource } = useSortable({ id: column.id, index })
  const title = String(column.columnDef.header)
  return (
    <div
      ref={ref}
      data-dragging={isDragSource}
      className="flex h-9 items-center gap-1 rounded-md bg-popover px-1 hover:bg-accent data-[dragging=true]:shadow-md"
    >
      <Button
        ref={handleRef}
        type="button"
        size="icon-xs"
        variant="ghost"
        className="cursor-grab touch-none text-muted-foreground active:cursor-grabbing"
        aria-label={`移动${title}列`}
        title="拖动排序，或按空格后用方向键移动"
      >
        <GripVertical />
      </Button>
      <label
        htmlFor={`column-${column.id}`}
        className="flex min-w-0 flex-1 items-center gap-2 text-sm"
      >
        <Checkbox
          id={`column-${column.id}`}
          aria-label={title}
          disabled={!column.getCanHide()}
          checked={column.getIsVisible()}
          onCheckedChange={(checked) =>
            column.toggleVisibility(checked === true)
          }
        />
        <span className="truncate">{title}</span>
      </label>
    </div>
  )
}
export function DataTableViewOptions({ table }: { table: ViewOptions }) {
  const pinned = table.getPinnedLeafColumns('start')
  const columns = table.getPinnedLeafColumns('center')
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="outline"
          aria-label="列设置"
          title="列设置"
        >
          <Settings2 />
          <span className="hidden @4xl:inline">列设置</span>
        </Button>
      </PopoverTrigger>
      <PopoverContent
        align="end"
        aria-label="列设置"
        className="w-60 gap-2 p-2"
      >
        <PopoverHeader className="px-2 py-1">
          <PopoverTitle>显示与排列</PopoverTitle>
        </PopoverHeader>
        <Separator />
        {pinned.map((column) => (
          <div
            key={column.id}
            className="flex items-center gap-2 px-2 text-sm text-muted-foreground"
          >
            <Pin className="size-4" />
            {String(column.columnDef.header)}
            <span className="ml-auto text-xs">已固定</span>
          </div>
        ))}
        <DragDropProvider
          sensors={sensors}
          onDragEnd={(event) => {
            if (!event.canceled)
              table.setColumnOrder(
                move(
                  columns.map((c) => c.id),
                  event,
                ),
              )
          }}
        >
          <div className="max-h-[min(52svh,24rem)] overflow-y-auto">
            {columns.map((column, index) => (
              <ColumnOption key={column.id} column={column} index={index} />
            ))}
          </div>
        </DragDropProvider>
        <Separator />
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="w-full justify-start"
          onClick={() => {
            table.resetColumnOrder()
            table.resetColumnSizing()
            table.resetColumnVisibility()
          }}
        >
          <RotateCcw />
          恢复默认
        </Button>
      </PopoverContent>
    </Popover>
  )
}
