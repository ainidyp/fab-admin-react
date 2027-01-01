---
name: test-frontend
description: 在 FBA Admin React 编写和维护 Vitest、Playwright 测试，构造接口数据、控制异步顺序、验证交互结果和定位回归用例失败。
---

# 前端测试开发

从要保护的行为选择观察点。数据转换和异步顺序可以单独验证。需要经过浏览器事件、路由、布局或多个控件配合的行为，用真实页面操作验证。回归用例要能在原问题出现时失败。

## 用 Vitest 验证转换

Vitest 使用 Node 环境，收集 `src/**/*.test.{ts,tsx}`。功能相关测试可以与实现相邻。以下独立示例要求将改名请求的路径 ID 与请求体分开，保留编号原值并忽略只读描述。实际开发按接口决定可写字段和转换规则。

`src/example/rename.ts`

```ts
import type { Id } from '@/lib/http/schema'

export function renameInput(draft: { id: Id; name: string }) {
  return { id: draft.id, data: { name: draft.name } }
}
```

`src/example/rename.test.ts`

```ts
import { expect, test } from 'vitest'
import { renameInput } from './rename'

test('保留原始编号，只提交可写内容', () => {
  const draft = { id: '007', name: '定稿', description: '只读' }
  expect(renameInput(draft)).toEqual({ id: '007', data: { name: '定稿' } })
})
```

测试真实实现时导入被测函数，避免在用例里复制转换逻辑。验证超大整数传输时，用原始 JSON 文本构造响应。若先创建不安全的 JS 数字，精度可能在模拟阶段就已丢失。

异步测试围绕要验证的状态变化安排请求和断言。可用 `vi.spyOn` 或 `vi.fn` 模拟返回结果，用可控的 Promise 决定完成顺序。

例如，验证旧响应是否覆盖新数据时，让后发请求先完成，待被测逻辑处理完迟到的响应再断言最终状态。若实现会取消旧请求，则验证取消是否生效、新请求是否仍能完成。用例结束后还原替换过的函数、全局对象和共享状态。

## 用 Playwright 验证失败后重试

项目以 `e2e` 模式独立构建和预览，用 `page.route` 模拟接口。下面是针对示例页面的完整用例。被测界面约定如下。

- 已登记的受保护页面 `/example/item` 展示条目名称。点击“编辑”出现名为“名称”的输入框及“保存”按钮。
- `GET /items` 返回条目数组，`PUT /items/{id}` 接收 `{ name }`。保存失败显示错误并保留草稿，成功后展示返回的条目。端点相对于项目请求前缀。
- 这是教学契约。测试其他页面时使用实际路由、菜单标识、可访问名称和请求语义。

`e2e/rename.spec.ts`

```ts
import { expect, test } from '@playwright/test'

test('保存失败可重试，成功后显示服务器返回值', async ({ page }) => {
  let item = { id: '007', name: '初稿' }
  const writes: unknown[] = []
  const menu = {
    id: 1,
    type: 1,
    path: '/example/item',
    component: '/example/item/index',
    meta: { title: '条目' },
  }
  const account = {
    id: 1,
    username: 'tester',
    nickname: '测试',
    is_staff: true,
    is_superuser: false,
    roles: [],
    join_time: '2025-01-01',
  }

  await page.addInitScript(() =>
    localStorage.setItem('fba-admin.session', 'demo'),
  )
  await page.route('**/api/v1/**', async (route) => {
    const req = route.request()
    const path = new URL(req.url()).pathname.slice('/api/v1'.length)
    const ok = (data: unknown) =>
      route.fulfill({ json: { code: 200, msg: '成功', data } })

    switch (req.method() + ' ' + path) {
      case 'POST /auth/refresh':
        return ok({ access_token: 'demo', session_uuid: 'demo' })
      case 'GET /sys/users/me':
        return ok(account)
      case 'GET /auth/codes':
        return ok([])
      case 'GET /sys/menus/sidebar':
        return ok([menu])
      case 'GET /items':
        return ok([item])
      case 'PUT /items/007':
        writes.push(req.postDataJSON())
        if (writes.length === 1)
          return route.fulfill({
            status: 400,
            json: { code: 400, msg: '名称已存在', data: null },
          })
        item = { ...item, name: '定稿 V2' }
        return ok(item)
      default:
        throw new Error('未预期的请求 ' + req.method() + ' ' + path)
    }
  })

  await page.goto('/example/item')
  await expect(page.getByText('初稿', { exact: true })).toBeVisible()
  const edit = page.getByRole('button', { name: '编辑', exact: true })
  const input = page.getByRole('textbox', { name: '名称' })
  const save = page.getByRole('button', { name: '保存', exact: true })
  await edit.click()
  await input.fill('临时值')
  await page.getByRole('button', { name: '取消', exact: true }).click()
  await edit.click()
  await expect(input).toHaveValue('初稿')
  expect(writes).toHaveLength(0)

  await input.fill('草案')
  await save.click()
  await expect(page.getByRole('alert')).toContainText('名称已存在')
  await expect(input).toHaveValue('草案')
  expect(writes).toEqual([{ name: '草案' }])

  await input.fill('定稿 v2')
  await save.click()
  const result = page.getByText('定稿 V2', { exact: true })
  await expect(result).toBeVisible()
  expect(writes).toEqual([{ name: '草案' }, { name: '定稿 v2' }])
  await page.reload()
  await expect(result).toBeVisible()
})
```

提交值与模拟返回值的大小写有意不同，便于识别界面是否只回显了草稿。刷新后的读取验证界面与模拟数据一致。

上例直接访问受保护页面，因此在导航前模拟会话恢复。公开页面可直接访问。测试登录、退出或换号时，让身份随被测流程变化，避免初始化脚本在每次加载时重置身份。

验证响应式布局时，切换视口并检查内容和操作是否可见。验证键盘交互时，观察焦点移动和操作结果。

## 运行与判读

在仓库根目录执行 `pnpm exec vitest run src/example/rename.test.ts` 或 `pnpm exec playwright test e2e/rename.spec.ts`，路径对应上面的示例。运行浏览器示例需要被测页面已接入。实际任务按文件或 `-g` 标题选择用例。

浏览器用例失败时，先区分预览启动、模拟数据和页面断言，再用保留的 trace 核对请求与界面变化。模拟响应可以证明前端按约定处理了结果，真实服务是否接受并保存数据需要另行联调。
