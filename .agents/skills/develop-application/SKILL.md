---
name: develop-application
description: 在 FBA Admin React 新增或维护业务页面与用户操作，完成接口接入、数据展示、交互提交和结果同步。适用于已有功能的局部修改及完整新功能开发。
---

# 前端应用开发

已有功能从要改变的操作进入。先确认页面已经拿到哪些数据、哪些操作已有接口支持。只改显示时可以直接调整渲染。新增写入时，沿输入、提交和后续读取确定影响范围。

## 组织一个功能

`@/` 指向 `src/`。接口按数据领域组织，功能内部按需要拆分页面、交互和数据转换。下面用虚构的条目功能演示从读取到改名的完整过程。

```text
src/
├── api/example/item.ts              接口与查询定义
├── features/example/item/
│   ├── page.item.tsx                条目列表
│   └── form.item.tsx                单行编辑
└── routes/_admin.example.item.tsx   受保护的文件路由
```

组件和类型用名词，操作函数用动词和对象。简单交互可直接留在页面内。多个页面需要同一数据时，使用 `api` 提供的函数或查询定义。

## 读取条目并修改名称

示例假定已登录的访问者可以改名。以下路径相对项目请求客户端的 `baseURL`，仅用于教学。`GET /items` 返回完整数组，`PUT /items/{id}` 只接收非空的 `name`，返回更新后的完整条目。改名不改变列表成员和顺序。

### 接口和查询

`src/api/example/item.ts`

```ts
import { queryOptions } from '@tanstack/react-query'
import { z } from 'zod/mini'
import { authenticated } from '@/lib/auth/request'
import { idSchema } from '@/lib/http/schema'

const itemSchema = z.object({ id: idSchema, name: z.string() })
const items = z.array(itemSchema)
const path = '/items'

export type Item = z.infer<typeof itemSchema>
export type RenameInput = Pick<Item, 'id' | 'name'>

export const itemListOptions = queryOptions({
  queryKey: ['items', 'list'],
  queryFn: async ({ signal }) =>
    items.parse(await authenticated(path, { signal })),
})

export async function renameItem({ id, name }: RenameInput) {
  const data = await authenticated(
    path + '/' + encodeURIComponent(String(id)),
    {
      method: 'PUT',
      data: { name },
    },
  )
  return itemSchema.parse(data)
}
```

`authenticated` 负责登录态，公开请求可用 `@/lib/http/client` 的 `request`。请求层已处理 `code`、`msg`、`data` 外层，普通成功响应直接解析 `data`。`params` 放查询串，`data` 放请求体。`idSchema` 接受安全整数和非空字符串，保留标识符原值。这里 ID 放在路径中，只有名称进入请求体。

### 页面读取

`src/features/example/item/page.item.tsx`

```tsx
import { useQuery } from '@tanstack/react-query'
import { itemListOptions } from '@/api/example/item'
import { Button } from '@/components/ui/button'
import { responseErrorMessage } from '@/lib/http/schema'
import { ItemRow } from './form.item'

export function Items() {
  const query = useQuery(itemListOptions)
  return (
    <>
      <h1 className="page-title">条目</h1>
      {query.isPending && <p role="status">正在读取…</p>}
      {query.error && (
        <div role="alert">
          {responseErrorMessage(query.error)}
          <Button type="button" onClick={() => void query.refetch()}>
            重试
          </Button>
        </div>
      )}
      {query.data?.length === 0 && <p>暂无条目</p>}
      <ul className="divide-y">
        {query.data?.map((item) => (
          <ItemRow key={item.id} item={item} />
        ))}
      </ul>
    </>
  )
}
```

查询负责加载与缓存。相同结果用于多个视图时直接派生，避免修改缓存中的原数组。能独立加载或重试的数据可分别查询。已有可用结果时，后台刷新失败仍可显示这些内容。

### 编辑和同步

`src/features/example/item/form.item.tsx`

```tsx
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { type Item, itemListOptions, renameItem } from '@/api/example/item'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { responseErrorMessage } from '@/lib/http/schema'

export function ItemRow({ item }: { item: Item }) {
  const [editing, setEditing] = useState(false)
  const client = useQueryClient()
  const save = useMutation({
    mutationFn: renameItem,
    onSuccess: (updated) => {
      client.setQueryData(itemListOptions.queryKey, (rows) =>
        rows?.map((row) => (row.id === updated.id ? updated : row)),
      )
      setEditing(false)
    },
  })

  return (
    <li className="py-2">
      {editing ? (
        <form
          onSubmit={(event) => {
            event.preventDefault()
            if (save.isPending) return
            const name = new FormData(event.currentTarget).get('name')
            if (typeof name === 'string') save.mutate({ id: item.id, name })
          }}
        >
          <fieldset disabled={save.isPending} className="flex gap-2">
            <Input
              name="name"
              aria-label="名称"
              defaultValue={item.name}
              required
            />
            <Button type="submit">{save.isPending ? '保存中…' : '保存'}</Button>
            <Button
              type="button"
              variant="outline"
              onClick={() => setEditing(false)}
            >
              取消
            </Button>
          </fieldset>
          {save.error && <p role="alert">{responseErrorMessage(save.error)}</p>}
        </form>
      ) : (
        <div className="flex items-center justify-between gap-2">
          <span>{item.name}</span>
          <Button
            type="button"
            variant="ghost"
            onClick={() => {
              save.reset()
              setEditing(true)
            }}
          >
            编辑
          </Button>
        </div>
      )}
    </li>
  )
}
```

选中的行已有输入所需数据，可直接回填。表单卸载时草稿随之释放，写入失败时保留输入。成功后以返回的名称更新界面，即使服务端规范化了输入也能显示正确结果。

如果写入只返回成功消息，或可能改变排序、筛选和总数，用 `client.invalidateQueries({ queryKey: itemListOptions.queryKey })` 使相应查询失效。按实际影响处理详情、选项或统计。写入已确认而重新读取失败时，提供重新读取入口，避免重复写入。

### 页面接入

`src/routes/_admin.example.item.tsx`

```tsx
import { createFileRoute } from '@tanstack/react-router'
import { Items } from '@/features/example/item/page.item'

export const Route = createFileRoute('/_admin/example/item')({
  component: Items,
})
```

`_admin` 是无路径布局。浏览器访问 `/example/item`。在 `src/navigation/menu.ts` 的 `pages` 数组增加下列登记项。

```json
{ "path": "/example/item", "title": "条目", "component": "/example/item/index" }
```

`pnpm dev` 或 `pnpm routes:generate` 生成路由树。实际本地菜单的 `path` 和 `component` 需与会话菜单匹配，登记页面本身不授予访问权。已有页面内的编辑无需新增路由。

## 按需使用的能力

**筛选与地址**　需要分享或通过历史恢复时，用 `validateSearch` 声明地址参数，可组合 `@/utils/search` 的 `paginationFields` 和 `searchText`。页面用 `const route = getRouteApi('/_admin/example/item')` 取得类型化路由，在组件中调用 `route.useSearch()` 读取已提交条件，使用 `route.useNavigate()` 返回的函数更新地址。查询键包含所有改变结果的参数。重置草稿和清除已提交条件分别处理。

**分页与表格**　接口返回分页数据时，用 `pageOf(itemSchema)` 解析。`useTable` 可展开 `@/components/data-table/options` 的 `pagedOptions`，将 `items`、`total_pages`、`total` 绑定到 `data`、`pageCount`、`rowCount`。表格从零计页，地址从一计页时设置 `pageIndex: page - 1`。在 `onPaginationChange` 中用 `functionalUpdate(updater, pagination)` 取得新状态，把新索引加一后写回地址。只有当前页数据时，本地过滤、排序也只覆盖当前页。选择集合按操作范围确定，提交用原始 ID。

**表单与联动**　需要持续管理字段时，用 `@tanstack/react-form` 的 `useForm` 设置 `defaultValues` 和 `onSubmit`，用 `form.Field` 绑定输入。`useStore(form.store, selector)` 订阅影响其他控件的值。依赖字段的查询将该值放入查询键，用 `enabled` 控制何时读取。区分初始化回填和用户主动更改。

**界面与操作**　局部补充信息可用 Popover，长详情可用 Sheet，集中编辑可用 Dialog。`@/hooks/use-session` 的 `useSession()` 提供会话上下文，`usePermissions()` 提供 `admin` 和 `can(code)` 等判断。根据已确认的访问语义组织入口，处理实际拒绝结果。

**文件与特殊数据**　上传使用 `FormData`，下载指定 `result: 'blob'`，需要成功消息时指定 `result: 'message'`。按契约区分省略字段、清空和零值。自由 JSON 含高精度数字时，在解析阶段使用适合的 `parseReviver` 并配合 `lossless-json` 序列化。图表可用 Recharts 与项目 Chart 容器组合，编辑结构化文本可用 CodeMirror。

## 验证结果

示例需要对应的模拟接口和菜单。检查打开页面能看到读取结果，取消不发写请求，失败可继续编辑，成功显示接口返回的名称。重新加载后核对再次读取的值。实际功能按改动补验相关入口、数据范围和调用方。
