import type {
  RowData,
  Table_RowPagination,
  TableFeatures,
  TableState_RowPagination,
} from '@tanstack/react-table'
import {
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
  InputGroupText,
} from '@/components/ui/input-group'
import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select'
import {
  Pagination,
  PaginationContent,
  PaginationItem,
} from '@/components/ui/pagination'

type PaginationProps<F extends TableFeatures, T extends RowData> = {
  pending: boolean
  table: Table_RowPagination<F, T> & { state: TableState_RowPagination }
}

export function DataTablePagination<
  F extends TableFeatures,
  T extends RowData,
>({ table, pending }: PaginationProps<F, T>) {
  const { pageIndex, pageSize } = table.state.pagination
  const count = table.getRowCount()
  if (!count && !pending) return null
  const sizes = [...new Set([10, 20, 50, 100, 200, pageSize])].sort(
    (a, b) => a - b,
  )
  const total = table.getPageCount()
  return (
    <Pagination
      aria-label="分页"
      aria-busy={pending}
      className="mt-4 flex-wrap items-center justify-end gap-3 text-sm tabular-nums @max-xs:gap-1"
    >
      <span className="mr-auto text-muted-foreground">
        {pending ? '正在加载…' : `共 ${count} 条`}
      </span>
      <div className="flex items-center gap-2">
        <span className="hidden font-medium @xl:inline">每页条数</span>
        <NativeSelect
          size="sm"
          aria-label="每页条数"
          disabled={pending}
          value={pageSize}
          onChange={(event) =>
            table.setPagination({
              pageSize: Number(event.target.value),
              pageIndex: 0,
            })
          }
        >
          {sizes.map((size) => (
            <NativeSelectOption key={size} value={size}>
              {size}
            </NativeSelectOption>
          ))}
        </NativeSelect>
      </div>
      <PaginationContent>
        <PaginationItem className="hidden @sm:block">
          <Button
            type="button"
            variant="outline"
            size="icon-sm"
            aria-label="首页"
            disabled={pending || !table.getCanPreviousPage()}
            onClick={table.firstPage}
          >
            <ChevronsLeft />
          </Button>
        </PaginationItem>
        <PaginationItem>
          <Button
            type="button"
            variant="outline"
            size="icon-sm"
            aria-label="上一页"
            disabled={pending || !table.getCanPreviousPage()}
            onClick={table.previousPage}
          >
            <ChevronLeft />
          </Button>
        </PaginationItem>
        <PaginationItem>
          <form
            onSubmit={(event) => {
              event.preventDefault()
              const value = Number(
                new FormData(event.currentTarget).get('page'),
              )
              if (!pending && value !== pageIndex + 1)
                table.setPageIndex(value - 1)
            }}
          >
            <InputGroup className="h-8 w-auto">
              <InputGroupInput
                key={pageIndex}
                name="page"
                type="number"
                min={1}
                max={pending ? undefined : total}
                disabled={pending}
                required
                aria-label="跳转页码"
                defaultValue={pageIndex + 1}
                className="w-14 flex-none [appearance:textfield] px-1 text-center @max-xs:w-10 [&::-webkit-inner-spin-button]:appearance-none"
              />
              <InputGroupAddon align="inline-end">
                <InputGroupText>/ {pending ? '—' : total}</InputGroupText>
              </InputGroupAddon>
            </InputGroup>
          </form>
        </PaginationItem>
        <PaginationItem>
          <Button
            type="button"
            variant="outline"
            size="icon-sm"
            aria-label="下一页"
            disabled={pending || !table.getCanNextPage()}
            onClick={table.nextPage}
          >
            <ChevronRight />
          </Button>
        </PaginationItem>
        <PaginationItem className="hidden @sm:block">
          <Button
            type="button"
            variant="outline"
            size="icon-sm"
            aria-label="末页"
            disabled={pending || !table.getCanLastPage()}
            onClick={table.lastPage}
          >
            <ChevronsRight />
          </Button>
        </PaginationItem>
      </PaginationContent>
    </Pagination>
  )
}
