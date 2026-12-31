import { Combobox as BaseCombobox } from '@base-ui/react/combobox'
import { useForm } from '@tanstack/react-form'
import { useQuery } from '@tanstack/react-query'
import { getRouteApi, Navigate } from '@tanstack/react-router'
import { functionalUpdate, useTable } from '@tanstack/react-table'
import { Search } from 'lucide-react'
import { useMemo } from 'react'
import { departmentTree } from '@/api/system/dept'
import { getUsers, userListKey } from '@/api/system/user'
import { DataTableColumnHeader } from '@/components/data-table/column-header'
import { pagedOptions } from '@/components/data-table/options'
import { DataTablePagination } from '@/components/data-table/pagination'
import { DataTableViewOptions } from '@/components/data-table/view-options'
import { Button } from '@/components/ui/button'
import {
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
} from '@/components/ui/combobox'
import { Empty } from '@/components/ui/empty'
import { Input } from '@/components/ui/input'
import { NativeSelect } from '@/components/ui/native-select'
import { Spinner } from '@/components/ui/spinner'
import {
  Table,
  TableBody,
  TableCell,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { usePermissions } from '@/hooks/use-session'
import { responseErrorMessage } from '@/lib/http/schema'
import { flattenTree } from '@/utils/tree'
import { AccountActions, Details } from './account.user'
import { Editor } from './form.user'
import { columns, features } from './table.user'

const route = getRouteApi('/_admin/system/user')

export function Users() {
  const search = route.useSearch()
  const navigate = route.useNavigate()
  const { page = 1, size = 20, username, phone, dept, status } = search
  const params = { page, size, username, phone, dept, status }
  const users = useQuery({
    queryKey: [...userListKey, params],
    queryFn: ({ signal }) => getUsers(params, signal),
  })
  const pagination = { pageIndex: page - 1, pageSize: size }
  const table = useTable({
    ...pagedOptions,
    features,
    columns,
    data: users.data?.items ?? [],
    pageCount: users.data?.total_pages,
    rowCount: users.data?.total ?? 0,
    state: { pagination },
    onPaginationChange: (updater) => {
      const { pageIndex, pageSize } = functionalUpdate(updater, pagination)
      void navigate({
        search: { ...params, page: pageIndex + 1, size: pageSize },
      })
    },
    getRowId: (row) => String(row.id),
    initialState: {
      columnPinning: { start: ['username'], end: ['actions'] },
      columnVisibility: { email: false, phone: false },
    },
  })
  const { admin } = usePermissions()
  const lastPage = table.getPageCount() || 1
  if (users.data && page > lastPage)
    return (
      <Navigate
        to="/system/user"
        replace
        search={{ ...params, page: lastPage }}
      />
    )

  return (
    <>
      <header className="mb-5 flex flex-wrap items-center justify-between gap-2">
        <h1 className="page-title">用户管理</h1>
        {admin && <Editor />}
      </header>
      <div className="filter-bar">
        <UserFilters key={JSON.stringify(search)} />
        <DataTableViewOptions table={table} />
      </div>
      {users.isPending ? (
        <Empty>
          <Spinner />
        </Empty>
      ) : users.error ? (
        <Empty role="alert">
          {responseErrorMessage(users.error)}
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => void users.refetch()}
          >
            重试
          </Button>
        </Empty>
      ) : !users.data?.items.length ? (
        <Empty>暂无数据</Empty>
      ) : (
        <div className="@container/table overflow-hidden rounded-md border">
          <Table className="management-table">
            <TableHeader>
              <TableRow>
                {table.getFlatHeaders().map((header) => (
                  <DataTableColumnHeader
                    key={header.id}
                    header={header}
                    className={
                      header.column.getIsPinned() === 'start'
                        ? 'sticky-start'
                        : undefined
                    }
                  />
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              {table.getRowModel().rows.map((row) => (
                <TableRow key={row.id}>
                  {row.getVisibleCells().map((cell) =>
                    cell.column.getIsPinned() === 'end' ? (
                      <TableCell key={cell.id} className="sticky-end">
                        <div className="table-actions">
                          <Details row={row.original} editable={admin} />
                          {admin && <Editor row={row.original} />}
                          <AccountActions row={row.original} />
                        </div>
                      </TableCell>
                    ) : (
                      <TableCell
                        key={cell.id}
                        className={
                          cell.column.getIsPinned() === 'start'
                            ? 'sticky-start'
                            : undefined
                        }
                        style={{ maxWidth: cell.column.getSize() }}
                        title={
                          typeof cell.getValue() === 'string'
                            ? String(cell.getValue())
                            : undefined
                        }
                      >
                        <table.FlexRender cell={cell} />
                      </TableCell>
                    ),
                  )}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
      <DataTablePagination table={table} />
    </>
  )
}

function UserFilters() {
  const { username, phone, dept, status, size = 20 } = route.useSearch()
  const navigate = route.useNavigate()
  const depts = useQuery(departmentTree())
  const departments = useMemo(
    () =>
      BaseCombobox.createItems(flattenTree(depts.data ?? []), {
        getValue: ({ node }) => String(node.id),
        getLabel: ({ node }) => node.name,
      }),
    [depts.data],
  )
  const filters = useForm({
    defaultValues: {
      username: username ?? '',
      phone: phone ?? '',
      status: status ?? '',
      dept: dept ?? null,
    },
    onSubmit: ({ value }) =>
      navigate({
        search: {
          size,
          username: value.username.trim() || undefined,
          phone: value.phone.trim() || undefined,
          status: value.status.trim() || undefined,
          dept: value.dept ?? undefined,
        },
      }),
  })

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault()
        void filters.handleSubmit()
      }}
      onReset={(event) => {
        event.preventDefault()
        filters.reset({ username: '', phone: '', status: '', dept: null })
        void navigate({ search: {} })
      }}
    >
      <filters.Field name="username">
        {(field) => (
          <Input
            className="min-w-28 flex-1 @lg:max-w-36"
            type="search"
            name="username"
            placeholder="用户名"
            aria-label="用户名"
            value={field.state.value}
            onChange={(event) => field.handleChange(event.target.value)}
          />
        )}
      </filters.Field>
      <filters.Field name="phone">
        {(field) => (
          <Input
            className="min-w-28 flex-1 @lg:max-w-36"
            type="search"
            name="phone"
            placeholder="手机号"
            aria-label="手机号"
            value={field.state.value}
            onChange={(event) => field.handleChange(event.target.value)}
          />
        )}
      </filters.Field>
      <div className="min-w-28 flex-1 *:w-full @lg:max-w-36 @3xl:max-w-48">
        <filters.Field name="dept">
          {(field) =>
            depts.isLoadingError ? (
              <Button
                type="button"
                variant="outline"
                className="px-2"
                title={responseErrorMessage(depts.error)}
                onClick={() => void depts.refetch()}
              >
                部门加载失败，重试
              </Button>
            ) : (
              <Combobox
                items={departments}
                name="dept"
                disabled={depts.isPending}
                value={field.state.value}
                onValueChange={(id) => field.handleChange(id)}
              >
                <ComboboxInput
                  aria-label="部门"
                  showClear
                  placeholder={depts.isPending ? '正在加载部门…' : '全部部门'}
                />
                <ComboboxContent className="pointer-events-auto min-w-52">
                  <ComboboxEmpty>无匹配项</ComboboxEmpty>
                  <ComboboxList>
                    {({ node, level }) => (
                      <ComboboxItem key={node.id} value={String(node.id)}>
                        <span style={{ paddingInlineStart: level * 16 }}>
                          {node.name}
                        </span>
                      </ComboboxItem>
                    )}
                  </ComboboxList>
                </ComboboxContent>
              </Combobox>
            )
          }
        </filters.Field>
      </div>
      <div className="min-w-28 flex-1 *:w-full @lg:max-w-48 @lg:min-w-0 @lg:flex-none">
        <filters.Field name="status">
          {(field) => (
            <NativeSelect
              name="status"
              aria-label="筛选状态"
              value={field.state.value}
              onChange={(e) => field.handleChange(e.target.value)}
            >
              <option value="">全部状态</option>
              <option value="1">启用</option>
              <option value="0">停用</option>
            </NativeSelect>
          )}
        </filters.Field>
      </div>
      <div className="flex items-center gap-1 @max-2xl:flex-1">
        <Button type="submit" variant="outline">
          <Search />
          查询
        </Button>
        <Button type="reset" variant="ghost">
          重置
        </Button>
      </div>
    </form>
  )
}
