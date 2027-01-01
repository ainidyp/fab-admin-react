import { expect, test } from '@playwright/test'

const records = [
  { id: 11, title: '查询用户', method: 'GET', path: '/users', cost_time: 12 },
  { id: 12, title: '新增用户', method: 'POST', path: '/users', cost_time: 3 },
  { id: 13, title: '读取菜单', method: 'GET', path: '/menus', cost_time: 108 },
].map((item) => ({
  ...item,
  status: 1,
  username: 'sample',
  ip: '127.0.0.1',
  trace_id: 'trace',
  code: '200',
  opera_time: '2026-01-01 00:00:00',
}))

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() =>
    localStorage.setItem('fba-admin.session', 'table-test'),
  )
  await page.route('**/api/v1/**', (route) => {
    const req = route.request()
    const ok = (data: unknown) =>
      route.fulfill({ json: { code: 200, msg: '', data } })
    const url = new URL(req.url())
    switch (url.pathname) {
      case '/api/v1/auth/refresh':
        return ok({ access_token: 'test', session_uuid: 'test-session-id' })
      case '/api/v1/sys/users/me':
        return ok({
          id: 1,
          username: 'sample',
          nickname: '示例',
          roles: [],
          is_superuser: false,
          is_staff: true,
          join_time: '2026-01-01',
        })
      case '/api/v1/auth/codes':
        return ok(['log:opera:del'])
      case '/api/v1/sys/menus/sidebar':
        return ok([
          {
            id: 1,
            type: 1,
            path: '/system/user',
            component: '/system/user/index',
            meta: { title: '用户管理' },
          },
          {
            id: 2,
            type: 1,
            path: '/log/opera',
            component: '/log/opera/index',
            meta: { title: '操作日志' },
          },
        ])
      case '/api/v1/sys/users':
        return ok({
          items: [
            {
              id: 2,
              is_staff: false,
              is_superuser: false,
              is_multi_login: false,
              join_time: '2026-01-01',
              username: 'sam',
              nickname: '小王',
              roles: [],
              status: 1,
            },
          ],
          total: 1,
          total_pages: 1,
        })
      case '/api/v1/sys/depts':
        return ok([])
      case '/api/v1/logs/opera':
        if (req.method() === 'DELETE') return ok(null)
        return ok({
          items: records,
          total: 41,
          page: Number(url.searchParams.get('page')),
          size: 20,
          total_pages: 3,
        })
      default:
        throw new Error(`未预期的接口 ${url.pathname}`)
    }
  })
  await page.goto('/log/opera')
  await expect(page.getByRole('row')).toHaveCount(4)
})

test('列宽和显隐随翻页保留，恢复默认不清除查询', async ({ page }) => {
  const resize = page.getByLabel('调整用户名列宽')
  const original = await resize.getAttribute('aria-valuenow')
  await resize.press('ArrowRight')
  const wider = await resize.getAttribute('aria-valuenow')
  expect(Number(wider)).toBeGreaterThan(Number(original))
  await resize.press('Home')
  await expect(resize).toHaveAttribute('aria-valuenow', String(original))
  await resize.press('ArrowRight')
  await page.getByRole('button', { name: '列设置' }).click()
  await page.getByRole('checkbox', { name: 'IP 地址' }).click()
  await page.keyboard.press('Escape')
  const ip = page.getByLabel('调整IP 地址列宽')
  await expect(ip).toHaveCount(0)
  await page.getByRole('searchbox', { name: '用户名' }).fill('sample')
  await page.getByRole('button', { name: '查询', exact: true }).click()
  await expect(page).toHaveURL(/username=sample/)
  await page.getByLabel('跳转页码').fill('3')
  await page.getByLabel('跳转页码').press('Enter')
  await expect(page).toHaveURL(/page=3/)
  await expect(resize).toHaveAttribute('aria-valuenow', String(wider))
  await expect(ip).toHaveCount(0)
  await page.getByRole('button', { name: '列设置' }).click()
  await page.getByRole('button', { name: '恢复默认' }).click()
  await expect(ip).toBeAttached()
  await expect(resize).toHaveAttribute('aria-valuenow', String(original))
  await expect(page).toHaveURL(/username=sample/)
  await expect(page.getByLabel('跳转页码')).toHaveValue('3')
})

test('本页排序与筛选只处理已返回记录，翻页清除选择和页内条件', async ({
  page,
}) => {
  const url = page.url()
  const first = page.getByRole('row').nth(1)
  await page.getByRole('button', { name: '按耗时对本页排序' }).click()
  await expect(first).toContainText('读取菜单')
  await page.getByLabel('本页请求方式').selectOption('GET')
  await page.getByLabel('本页路径').fill('/users')
  await expect(page.getByRole('row')).toHaveCount(2)
  await expect(page.getByText('共 41 条')).toBeVisible()
  await expect(page).toHaveURL(url)
  await page.getByLabel('全选本页').check()
  await page.getByRole('button', { name: '删除所选' }).click()
  const dialog = page.getByRole('alertdialog')
  await expect(dialog).toContainText('本页 1 条操作日志')
  const deleting = page.waitForRequest((req) => req.method() === 'DELETE')
  await dialog.getByRole('button', { name: '删除所选' }).click()
  expect((await deleting).postDataJSON()).toEqual({ pks: [11] })
  await expect(dialog).toBeHidden()
  await page.getByLabel('全选本页').check()
  await page.getByRole('button', { name: '下一页' }).click()
  await expect(page).toHaveURL(/page=2/)
  await expect(page.getByLabel('全选本页')).not.toBeChecked()
  await expect(page.getByLabel('本页请求方式')).toHaveValue('')
  await expect(page.getByLabel('本页路径')).toHaveValue('')
  await expect(page.getByRole('row')).toHaveCount(4)
  await expect(first).toContainText('查询用户')
})

test('默认地址下重置清除页内条件、排序和勾选，但保留列宽', async ({ page }) => {
  const grip = page.getByLabel('调整用户名列宽')
  await grip.press('ArrowRight')
  const width = await grip.getAttribute('aria-valuenow')
  await page.getByRole('button', { name: '按耗时对本页排序' }).click()
  await page.getByLabel('本页请求方式').selectOption('GET')
  await page.getByLabel('本页路径').fill('/users')
  await page.getByLabel('全选本页').check()
  const remove = page.getByRole('button', { name: '删除所选' })
  await expect(remove).toBeVisible()
  await page.getByRole('button', { name: '重置', exact: true }).click()
  await expect(page.getByLabel('本页请求方式')).toHaveValue('')
  await expect(page.getByLabel('本页路径')).toHaveValue('')
  await expect(page.getByLabel('全选本页')).not.toBeChecked()
  await expect(remove).toHaveCount(0)
  await expect(page.locator('th[aria-sort]')).toHaveCount(0)
  await expect(page.getByRole('row')).toHaveCount(4)
  await expect(grip).toHaveAttribute('aria-valuenow', String(width))
})

test('前进后退恢复查询，不恢复上一页勾选或本页筛选', async ({ page }) => {
  const method = page.getByLabel('本页请求方式')
  const all = page.getByLabel('全选本页')
  const jump = page.getByLabel('跳转页码')
  await page.getByRole('button', { name: '下一页' }).click()
  await expect(jump).toHaveValue('2')
  await method.selectOption('GET')
  await all.check()
  await page.goBack()
  await expect(jump).toHaveValue('1')
  await expect(method).toHaveValue('')
  await expect(all).not.toBeChecked()
  await method.selectOption('POST')
  await all.check()
  await page.goForward()
  await expect(jump).toHaveValue('2')
  await expect(method).toHaveValue('')
  await expect(page.getByRole('button', { name: '删除所选' })).toHaveCount(0)
})

test('用户与操作日志的列设置独立，查询只提交支持的条件', async ({ page }) => {
  const nav = page.getByRole('navigation', { name: '主导航' })
  const grip = page.getByLabel('调整用户名列宽')
  const original = await grip.getAttribute('aria-valuenow')
  await nav.getByRole('link', { name: '用户管理' }).click()
  await expect(page.getByText('小王')).toBeVisible()
  await grip.press('ArrowRight')
  await page.getByRole('button', { name: '列设置' }).click()
  await page.getByRole('checkbox', { name: '状态' }).click()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('columnheader', { name: '状态' })).toHaveCount(0)
  await nav.getByRole('link', { name: '操作日志' }).click()
  await expect(grip).toHaveAttribute('aria-valuenow', String(original))
  await expect(page.getByRole('columnheader', { name: '状态' })).toBeVisible()
  const next = page.waitForRequest((req) => req.url().includes('/logs/opera?'))
  await page.goto('/log/opera?username=0007&status=0&unused=ignored')
  const params = new URL((await next).url()).searchParams
  expect(Object.fromEntries(params)).toEqual({
    username: '0007',
    status: '0',
    page: '1',
    size: '20',
  })
})
test('桌面宽表固定表头和操作单元格，移动端只在表内滚动', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 })
  await page.getByRole('button', { name: '列设置' }).click()
  await page.getByRole('checkbox', { name: '请求路径' }).click()
  await page.keyboard.press('Escape')
  const actions = page.getByRole('columnheader', { name: '操作', exact: true })
  await expect(actions).toHaveCSS('position', 'sticky')
  const cell = page.getByRole('row').nth(1).getByRole('cell').last()
  await expect(cell).toHaveCSS('position', 'sticky')
  await page.setViewportSize({ width: 390, height: 844 })
  const box = page.locator('[data-slot="table-container"]')
  expect(await box.evaluate((el) => el.scrollWidth > el.clientWidth)).toBe(true)
  expect(
    await page
      .locator('main')
      .evaluate((el) => el.scrollWidth - el.clientWidth),
  ).toBe(0)
  await box.evaluate((el) => {
    el.scrollLeft = el.scrollWidth
  })
  await expect(cell.getByRole('button', { name: '详情' })).toBeInViewport()
})

test('隐藏列调序后恢复显示，列头与数据对应，恢复默认保留分页', async ({
  page,
}) => {
  await page.goto('/log/opera?size=25')
  await expect(page.getByLabel('每页条数')).toHaveValue('25')
  const settings = page.getByRole('button', { name: '列设置' })
  await settings.click()
  const toggle = page.getByRole('checkbox', { name: 'IP 地址' })
  await toggle.click()
  const handle = page.getByRole('button', { name: '移动IP 地址列' })
  await handle.press('Space')
  await handle.press('ArrowUp')
  await handle.press('ArrowUp')
  await handle.press('ArrowUp')
  await handle.press('Space')
  await expect(
    page.getByRole('dialog', { name: '列设置' }).getByRole('checkbox').nth(1),
  ).toHaveAccessibleName('IP 地址')
  await toggle.click()
  await page.keyboard.press('Escape')
  const headers = page.locator('thead th')
  const names = await headers.allTextContents()
  expect(names.indexOf('IP 地址')).toBeLessThan(names.indexOf('请求方式'))
  await expect(
    page
      .locator('tbody tr')
      .first()
      .locator('td')
      .nth(names.indexOf('请求方式')),
  ).toHaveText('GET')
  await settings.click()
  await page.getByRole('button', { name: '恢复默认' }).click()
  const reset = await headers.allTextContents()
  expect(reset.indexOf('IP 地址')).toBeGreaterThan(reset.indexOf('请求方式'))
  await expect(page).toHaveURL(/size=25/)
})

test('按服务端页数翻页，历史记录恢复页码、每页条数和查询', async ({ page }) => {
  await page.goto('/log/opera?size=25&username=0007')
  const jump = page.getByLabel('跳转页码')
  const size = page.getByLabel('每页条数')
  const button = (name: string) =>
    page.getByRole('button', { name, exact: true })
  await expect(jump).toHaveAttribute('max', '3')
  await expect(button('首页')).toBeDisabled()
  await expect(button('上一页')).toBeDisabled()
  await button('末页').click()
  await expect(jump).toHaveValue('3')
  await expect(button('下一页')).toBeDisabled()
  await expect(button('末页')).toBeDisabled()
  await button('上一页').click()
  await expect(jump).toHaveValue('2')
  await size.selectOption('10')
  await expect(jump).toHaveValue('1')
  await expect(size).toHaveValue('10')
  await page.goBack()
  await expect(jump).toHaveValue('2')
  await expect(size).toHaveValue('25')
  await page.goForward()
  await expect(jump).toHaveValue('1')
  await expect(size).toHaveValue('10')
  await expect(page.getByRole('searchbox', { name: '用户名' })).toHaveValue(
    '0007',
  )
  await button('下一页').click()
  await expect(jump).toHaveValue('2')
  await button('首页').click()
  await expect(jump).toHaveValue('1')
})

test('列调序后翻页保持列宽与分页位置，撤下旧行与批量操作', async ({ page }) => {
  await page.getByRole('button', { name: '列设置' }).click()
  const move = page.getByRole('button', { name: '移动请求方式列' })
  await move.press('Space')
  await move.press('ArrowUp')
  await move.press('Space')
  await page.keyboard.press('Escape')
  await expect(page.locator('thead th').nth(2)).toHaveText('请求方式')

  const heading = await page.locator('thead').elementHandle()
  const nav = page.getByRole('navigation', { name: '分页' })
  const footer = await nav.elementHandle()
  const box = await nav.boundingBox()
  const widths = () =>
    page
      .locator('thead th')
      .evaluateAll((cells) =>
        cells.map((cell) => cell.getBoundingClientRect().width),
      )
  const initialWidths = await widths()
  await page.getByLabel('全选本页').check()
  let release!: () => void
  const pending = new Promise<void>((resolve) => {
    release = resolve
  })
  await page.route('**/api/v1/logs/opera?*', async (route) => {
    await pending
    await route.fulfill({
      json: {
        code: 200,
        msg: '成功',
        data: {
          items: [{ ...records[0], id: 99, title: '下一页记录' }],
          total: 41,
          total_pages: 3,
        },
      },
    })
  })
  try {
    await page.getByRole('button', { name: '下一页' }).click()
    await expect(page.locator('tbody')).toHaveAttribute('aria-busy', 'true')
    expect(await heading.evaluate((el) => el.isConnected)).toBe(true)
    expect(await footer.evaluate((el) => el.isConnected)).toBe(true)
    await expect(page.getByLabel('跳转页码')).toHaveValue('2')
    await expect(page.getByRole('button', { name: '下一页' })).toBeDisabled()
    await expect(page.getByLabel('全选本页')).toBeDisabled()
    await expect(page.getByRole('button', { name: '删除所选' })).toHaveCount(0)
    await expect(page.locator('tbody button')).toHaveCount(0)
    await expect(page.locator('tbody')).not.toContainText('查询用户')
    expect((await nav.boundingBox())?.y).toBe(box?.y)
    expect(await widths()).toEqual(initialWidths)
  } finally {
    release()
  }
  await expect(page.locator('tbody')).toContainText('下一页记录')
  await expect(nav).toContainText('共 41 条')
  await expect(page.getByLabel('全选本页')).not.toBeChecked()
  await page.goBack()
  await expect(page.locator('tbody')).toContainText('查询用户')
})
