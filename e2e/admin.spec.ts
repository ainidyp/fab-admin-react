import { expect, type Page, test } from '@playwright/test'

const menus = [
  ['/analytics', '/dashboard/analytics/index'],
  ['/monitor/server', '/monitor/server/index'],
  ['/monitor/redis', '/monitor/redis/index'],
  ['/workspace', '/dashboard/workspace/index'],
  ['/system/user', '/system/user/index'],
  ['/system/role', '/system/role/index'],
  ['/system/dept', '/system/dept/index'],
  ['/system/menu', '/system/menu/index'],
  ['/system/plugin', '/system/plugin/index'],
  ['/system/data-scope', '/system/data-permission/scope/index'],
  ['/system/data-rule', '/system/data-permission/rule/index'],
  ['/scheduler/manage', '/scheduler/manage/index'],
  ['/scheduler/record', '/scheduler/record/index'],
  ['/log/opera', '/log/opera/index'],
  ['/log/online', '/monitor/online/index'],
  ['/log/login', '/log/login/index'],
  ['/plugins/dict', '/plugins/dict/views/index'],
  ['/plugins/config', '/plugins/config/views/index'],
  ['/plugins/notice', '/plugins/notice/views/index'],
  ['/profile', '/_core/profile/index'],
].map(([path, component], i) => ({
  id: i + 1,
  type: 1,
  path,
  component,
  meta: { title: path },
}))
const userFlags = {
  is_staff: false,
  is_superuser: false,
  is_multi_login: false,
  join_time: '2026-01-01',
}
const menuFlags = { status: 1, sort: 0, display: 1, cache: 0 }
const dept = { id: 7, name: '研发部', status: 1, sort: 0 }
const role = { id: 4, name: '运营', status: 1, is_filter_scopes: true }
const result = (items: unknown[]) => ({
  total: items.length,
  items,
  page: 1,
  size: 20,
  total_pages: 1,
})
async function backend(page: Page, admin = true) {
  const writes: { path: string; method: string; data: unknown }[] = []
  const reads: string[] = []
  let fail = false
  const replies: Record<string, unknown> = {
    '/auth/refresh': { access_token: 'test', session_uuid: 'test-session-id' },
    '/sys/users/me': {
      username: 'sample',
      nickname: '示例',
      is_superuser: admin,
      is_staff: admin,
      roles: ['运营'],
      id: 1,
      join_time: '2025-08-20',
    },
    '/sys/menus/sidebar': menus,
    '/sys/plugins': [
      {
        plugin: {
          name: 'example',
          summary: '示例插件',
          version: '1',
          enable: '1',
        },
      },
    ],
    '/sys/plugins/changed': false,
    '/auth/codes': [],
    '/sys/depts': [dept],
    '/sys/roles/all': [role],
    '/sys/roles': result([role]),
    '/sys/roles/4/menus': [],
    '/sys/roles/4/scopes': [3, 17],
    '/sys/data-scopes/all': [{ id: 3, name: '全部部门' }],
    '/sys/menus': [
      {
        ...menuFlags,
        id: 10,
        title: '管理',
        type: 0,
        name: 'System',
        children: [
          {
            ...menuFlags,
            id: 11,
            type: 1,
            name: 'Users',
            parent_id: 10,
            title: '成员',
          },
        ],
      },
    ],
    '/sys/users': result([
      {
        ...userFlags,
        id: 2,
        username: 'alice',
        nickname: '小林',
        roles: [role],
        status: 1,
        dept,
        dept_id: dept.id,
      },
    ]),
    '/sys/data-scopes': result([{ id: 3, name: '全部部门', status: 1 }]),
    '/sys/data-scopes/3/rules': { rules: [{ id: 5 }] },
    '/sys/data-rules/all': [{ id: 5, name: '部门规则' }],
    '/sys/data-rules': result([]),
    '/sys/data-rules/models': ['User'],
    '/sys/data-rules/models/User/columns': [{ key: 'id', comment: '编号' }],
    '/sys/data-rules/value-template-variables': [],
    '/sys/dict-types': result([{ id: 1, name: '状态', code: 'state' }]),
    '/sys/dict-types/1': { id: 1, name: '状态' },
    '/sys/dict-datas': result([]),
    '/sys/configs': result([
      {
        id: 9,
        name: '登录配置',
        key: 'LOGIN_CAPTCHA_ENABLED',
        type: 'LOGIN',
        is_frontend: false,
        value: 'false',
      },
    ]),
    '/sys/notices': result([]),
    '/oauth2/me/bindings': [],
    '/logs/login': result([
      { id: 23, username: 'alice', status: 1, login_time: '2026-01-01' },
    ]),
    '/schedulers': result([
      {
        id: 12,
        total_run_count: 0,
        one_off: false,
        name: '同步',
        type: 1,
        crontab: '0 1 * * *',
        status: 1,
      },
    ]),
    '/task-results': result([
      {
        id: 41,
        task_id: 'abcd-1',
        name: 'system.sync',
        status: 'PENDING',
        queue: 'default',
      },
      {
        id: 42,
        task_id: 'abcd-2',
        name: 'system.review',
        status: 'SUCCESS',
        queue: 'priority',
      },
    ]),
    '/monitors/sessions': [
      {
        id: 7,
        session_uuid: 'older-session',
        device: 'PC',
        username: 'sample',
        nickname: '示例',
        ip: '127.0.0.1',
        browser: 'Chrome',
        os: 'Windows',
        status: 0,
        last_login_time: '2026-01-01',
        expire_time: '2026-12-01',
      },
    ],
    '/tasks/registered': [{ name: '同步', task: 'sync' }],
  }
  await page.addInitScript(() =>
    localStorage.setItem('fba-admin.session', 'test-session'),
  )
  await page.route('**/api/v1/**', (route) => {
    const r = route.request()
    const u = new URL(r.url())
    const path = u.pathname.slice('/api/v1'.length)
    if (r.method() !== 'GET' && path !== '/auth/refresh') {
      writes.push({
        path: path + u.search,
        method: r.method(),
        data: r.postDataJSON(),
      })
      if (fail) {
        fail = false
        return route.fulfill({
          status: 400,
          json: { code: 400, msg: '名称已存在', data: null },
        })
      }
    } else if (!(path in replies)) throw new Error(`未预期的请求 ${path}`)
    if (r.method() === 'GET') reads.push(path)
    return route.fulfill({
      json: { code: 200, msg: '成功', data: replies[path] ?? null },
    })
  })
  return {
    writes,
    reads,
    replies,
    failNext: () => {
      fail = true
    },
  }
}
const button = (page: Page, name: string) =>
  page.getByRole('button', { name, exact: true })
async function choose(page: Page, field: string, option: string) {
  const input = page
    .getByRole('dialog')
    .getByRole('combobox', { name: field, exact: true })
  await input.fill(option)
  await page.getByRole('option', { name: option, exact: true }).click()
}
async function save(page: Page) {
  const dialog = page.getByRole('dialog').last()
  await dialog.getByRole('button', { name: '保存' }).click()
  await expect(dialog).toBeHidden()
}
test('用户表单提交部门和角色，权限变更会二次确认', async ({ page }) => {
  const { writes } = await backend(page)
  await page.goto('/system/user')
  await button(page, '新增用户').click()
  const dialog = page.getByRole('dialog')
  await dialog.getByLabel('用户名').fill('bob')
  await dialog.getByLabel('初始密码').fill('sample-pass')
  await choose(page, '所属部门', '研发部')
  await choose(page, '角色', '运营')
  await page.keyboard.press('Tab')
  await save(page)
  expect(writes[0]).toMatchObject({
    path: '/sys/users',
    method: 'POST',
    data: { username: 'bob', dept_id: 7, role_ids: [4] },
  })
  await button(page, '权限').click()
  await dialog.getByRole('button', { name: '停用' }).first().click()
  expect(writes).toHaveLength(1)
  await page
    .getByRole('alertdialog')
    .last()
    .getByRole('button', { name: '停用' })
    .click()
  await expect
    .poll(() => writes[1]?.path)
    .toBe('/sys/users/2/permissions?type=status')
})
test('菜单授权包含上级并保留不可见的授权，数据范围可以解除关联', async ({
  page,
}) => {
  const { writes, replies } = await backend(page)
  replies['/sys/roles/4/menus'] = [{ id: 90, children: [{ id: 91 }] }]
  await page.goto('/system/role')
  await button(page, '菜单授权').click()
  await page.getByLabel('成员').check()
  await save(page)
  expect(writes[0]).toMatchObject({
    path: '/sys/roles/4/menus',
    method: 'PUT',
    data: { menu_ids: [10, 11, 90, 91] },
  })
  await page.goto('/system/data-scope')
  await button(page, '关联规则').click()
  await page
    .locator('[data-slot=combobox-chip]')
    .filter({ hasText: '部门规则' })
    .getByRole('button')
    .click()
  await save(page)
  expect(writes[1]).toMatchObject({
    path: '/sys/data-scopes/3/rules',
    data: { rule_ids: [] },
  })
})
test('编辑角色只提交一次，保存期间禁止关闭，失败后可取消并重新打开', async ({
  page,
}) => {
  await backend(page)
  const writes: unknown[] = []
  let finish!: () => void
  const pending = new Promise<void>((resolve) => {
    finish = resolve
  })
  await page.route('**/api/v1/sys/roles/4', async (route) => {
    writes.push(route.request().postDataJSON())
    await pending
    await route.fulfill({
      status: 400,
      json: { code: 400, msg: '角色名称已存在', data: null },
    })
  })
  await page.goto('/system/role')
  await button(page, '编辑').click()
  const dialog = page.getByRole('dialog')
  const name = dialog.getByLabel('角色名称')
  await name.fill('审计')
  await dialog.getByRole('checkbox', { name: '按数据范围过滤' }).uncheck()
  await button(page, '保存').click()
  try {
    await expect(button(page, '提交中…')).toBeDisabled()
    await page.keyboard.press('Escape')
    await page.mouse.click(5, 5)
    await expect(dialog).toBeVisible()
    await name.press('Enter')
    await expect(button(page, '取消')).toBeDisabled()
  } finally {
    finish()
  }
  await expect(dialog.getByRole('alert')).toHaveText('角色名称已存在')
  await expect(name).toHaveValue('审计')
  expect(writes).toEqual([
    { name: '审计', status: 1, is_filter_scopes: false, remark: null },
  ])
  await page.keyboard.press('Escape')
  await expect(dialog).toBeHidden()
  await button(page, '编辑').click()
  await expect(name).toHaveValue('运营')
  await expect(dialog.getByRole('checkbox')).toBeChecked()
  await expect(dialog.getByRole('alert')).toHaveCount(0)
})
test('失败保留原输入，未分配操作权限时不显示写入入口', async ({ page }) => {
  const service = await backend(page)
  service.failNext()
  await page.goto('/system/dept')
  await button(page, '编辑').click()
  const name = page.getByRole('dialog').getByLabel('部门名称')
  await name.fill('产品部')
  await button(page, '保存').click()
  await expect(page.getByRole('alert')).toHaveText('名称已存在')
  await expect(name).toHaveValue('产品部')
  await name.fill('设计部')
  await save(page)
  expect(service.writes[1]).toMatchObject({ data: { name: '设计部' } })
  await backend(page, false)
  await page.goto('/system/user')
  await expect(page.getByText('alice')).toBeVisible()
  await expect(button(page, '新增用户')).toHaveCount(0)
  await expect(button(page, '删除')).toHaveCount(0)
})
test('字典项保留类型，重置不丢失父级', async ({ page }) => {
  const { writes } = await backend(page)
  await page.goto('/plugins/dict')
  await button(page, '字典项').click()
  await page.getByRole('searchbox', { name: '标签' }).fill('正常')
  await button(page, '查询').click()
  await expect(page).toHaveURL(/label=/)
  await button(page, '重置').click()
  await expect(page).toHaveURL(/type_id=1/)
  await button(page, '新增字典项').click()
  const modal = page.getByRole('dialog')
  await modal.getByLabel('标签').fill('正常')
  await modal.getByLabel('值', { exact: true }).fill('1')
  await save(page)
  expect(writes[0]).toMatchObject({
    path: '/sys/dict-datas',
    data: { type_id: 1, value: '1', label: '正常' },
  })
})
test('批量接口区分参数数组、主键列表和调度动作', async ({ page }) => {
  const { writes } = await backend(page)
  for (const [url, label] of [
    ['/plugins/config', '删除'],
    ['/log/login', '删除'],
    ['/scheduler/manage', '立即执行'],
  ]) {
    await page.goto(url)
    if (url === '/scheduler/manage') {
      await button(page, '更多操作').click()
      await page.getByRole('menuitem', { name: label }).click()
    } else await button(page, label).click()
    await page
      .getByRole('alertdialog')
      .getByRole('button', { name: label })
      .click()
    await expect(page.getByRole('alertdialog')).toBeHidden()
  }
  expect(writes).toMatchObject([
    { path: '/sys/configs', method: 'DELETE', data: [9] },
    { path: '/logs/login', method: 'DELETE', data: { pks: [23] } },
    { path: '/schedulers/12/execute', method: 'POST' },
  ])
})
test('保存规则与间隔任务', async ({ page }) => {
  const { writes } = await backend(page)
  await page.goto('/system/data-rule')
  await button(page, '新增规则').click()
  const modal = page.getByRole('dialog')
  await modal.getByLabel('规则名称').fill('本用户')
  await choose(page, '模型', '用户')
  await choose(page, '字段', '编号')
  await modal.getByLabel('比较值').fill('1')
  await save(page)
  expect(writes[0]).toMatchObject({
    path: '/sys/data-rules',
    data: { model: 'User', column: 'id', value: '1' },
  })
  await page.goto('/scheduler/manage')
  await button(page, '新增任务').click()
  await modal.getByLabel('名称', { exact: true }).fill('任务')
  await modal.getByLabel('任务', { exact: true }).fill('sy')
  await page.getByRole('option', { name: /sync/ }).click()
  await expect(modal.getByLabel('任务', { exact: true })).toHaveValue('sync')
  await expect(modal.getByRole('textbox', { name: '位置参数' })).toBeVisible()
  await save(page)
  expect(writes[1]).toMatchObject({
    path: '/schedulers',
    data: { task: 'sync', interval_every: 1, type: 0, args: [], kwargs: {} },
  })
})

test('修改资料、发布公告和插件停用仅提交确认的操作', async ({ page }) => {
  const { writes } = await backend(page)
  await page.goto('/profile')
  await button(page, '修改昵称').click()
  const dialog = page.getByRole('dialog')
  await dialog.getByLabel('昵称').fill('新昵称')
  await save(page)
  await page.goto('/plugins/notice')
  await button(page, '新增通知公告').click()
  await dialog.getByLabel('标题').fill('通知')
  await dialog.getByLabel('内容').fill('通知正文')
  await save(page)
  await page.goto('/system/plugin')
  await button(page, '停用').click()
  const confirmation = page.getByRole('alertdialog')
  await confirmation.getByRole('button', { name: '取消' }).click()
  await expect(confirmation).toBeHidden()
  expect(writes).toHaveLength(2)
  await button(page, '停用').click()
  await confirmation.getByRole('button', { name: '停用' }).click()
  await expect(confirmation).toBeHidden()
  expect(writes).toMatchObject([
    {
      path: '/sys/users/me/nickname',
      method: 'PUT',
      data: { nickname: '新昵称' },
    },
    {
      path: '/sys/notices',
      method: 'POST',
      data: { title: '通知', content: '通知正文', status: 1, type: 0 },
    },
    { path: '/sys/plugins/example/status', method: 'PUT' },
  ])
})

test('日志和执行记录按内容宽度布局，桌面查询和本页筛选同排，窄屏不溢出', async ({
  page,
}) => {
  const { replies } = await backend(page)
  replies['/logs/login'] = result([
    {
      id: 23,
      username: 'alice',
      browser: 'HeadlessChrome 161.0.0.0',
      os: 'Windows 10',
      status: 1,
      login_time: '2026-01-01',
    },
  ])
  replies['/logs/opera'] = result([
    {
      id: 25,
      title: '用户信息',
      method: 'GET',
      path: '/users',
      status: 1,
      opera_time: '2026-01-01',
      code: '200',
      trace_id: 'trace',
      cost_time: 40,
    },
  ])
  for (const [url, filter, secondary] of [
    ['/log/login', '本页浏览器', '本页系统'],
    ['/log/opera', '本页请求方式', '本页路径'],
    ['/scheduler/record', '本页状态', '本页队列'],
  ]) {
    await page.goto(url)
    const main = page.getByRole('main')
    await expect(main.getByLabel(filter)).toBeEnabled()
    const controls = [
      main.getByRole('searchbox').first(),
      button(page, '查询'),
      button(page, '重置'),
      main.getByLabel(filter),
      main.getByLabel(secondary),
      button(page, '列设置'),
    ]
    for (const width of [1440, 1280, 1024, 390]) {
      await page.setViewportSize({ width, height: 800 })
      await expect(
        button(page, width === 390 ? '打开导航' : '收起侧栏'),
      ).toBeVisible()
      const boxes = await Promise.all(
        controls.map(async (control) => {
          const box = await control.boundingBox()
          if (!box) throw new Error('筛选控件未显示')
          return box
        }),
      )
      if (width !== 390) {
        expect(new Set(boxes.map((box) => box.y)).size, url).toBe(1)
        for (const [index, box] of boxes.slice(1).entries()) {
          expect(box.x).toBeGreaterThanOrEqual(
            boxes[index].x + boxes[index].width,
          )
        }
      } else {
        expect(boxes[3].y).toBeGreaterThan(boxes[0].y)
        expect(boxes[3].y).toBe(boxes[5].y)
      }
      expect(await main.evaluate((el) => el.scrollWidth - el.clientWidth)).toBe(
        0,
      )
    }
  }
})

test('登录日志和执行记录在没有地址参数时也能重置本页筛选与勾选', async ({
  page,
}) => {
  const { replies, writes } = await backend(page)
  replies['/logs/login'] = result([
    {
      id: 23,
      username: 'alice',
      browser: 'Chrome',
      status: 1,
      login_time: '2026-01-01',
    },
    {
      id: 24,
      username: 'bob',
      browser: 'Edge',
      status: 1,
      login_time: '2026-01-01',
    },
  ])
  for (const [url, label, value] of [
    ['/log/login', '本页浏览器', 'Chrome'],
    ['/scheduler/record', '本页状态', 'SUCCESS'],
  ]) {
    await page.goto(url)
    await page.getByLabel(label).selectOption(value)
    await page.getByLabel('全选本页').check()
    await expect(button(page, '删除所选')).toBeVisible()
    await button(page, '重置').click()
    await expect(page.getByLabel(label)).toHaveValue('')
    await expect(page.getByLabel('全选本页')).not.toBeChecked()
    await expect(button(page, '删除所选')).toHaveCount(0)
    await expect(page.locator('tbody tr')).toHaveCount(2)
  }
  expect(writes).toHaveLength(0)
})

test('日志选择只作用于当前查询，清空和删除分开', async ({ page }) => {
  const { writes } = await backend(page)
  await page.goto('/log/login')
  await page.getByLabel('全选本页').check()
  await expect(button(page, '删除所选')).toBeVisible()
  await page.getByRole('searchbox', { name: '用户名' }).fill('alice')
  await button(page, '查询').click()
  await expect(page).toHaveURL(/username=alice/)
  await expect(button(page, '删除所选')).toHaveCount(0)
  await page.getByLabel('全选本页').check()
  await button(page, '删除所选').click()
  await page
    .getByRole('alertdialog')
    .getByRole('button', { name: '删除所选' })
    .click()
  await expect(page.getByRole('alertdialog')).toBeHidden()
  expect(writes).toMatchObject([
    { path: '/logs/login', method: 'DELETE', data: { pks: [23] } },
  ])
})

test('续期时不重放写入请求', async ({ page }) => {
  const { reads } = await backend(page)
  let submitted = 0
  await page.route('**/sys/depts', (route) => {
    if (route.request().method() === 'GET') return route.fallback()
    submitted++
    return route.fulfill({
      status: 401,
      json: { code: 401, msg: '登录已过期', data: null },
    })
  })
  await page.goto('/system/dept')
  await button(page, '新增部门').click()
  await page.getByRole('dialog').getByLabel('部门名称').fill('设计部')
  await button(page, '保存').click()
  await expect(page.getByRole('alert')).toContainText('登录已过期')
  expect(submitted).toBe(1)
  for (const path of ['/sys/users/me', '/auth/codes', '/sys/menus/sidebar'])
    expect(reads.filter((p) => p === path)).toHaveLength(1)
})

test('角色读取失败保留用户输入，重试后保留不可见的原授权', async ({ page }) => {
  const { writes } = await backend(page)
  let unavailable = true
  await page.route('**/api/v1/sys/roles/all', (route) => {
    if (unavailable)
      return route.fulfill({
        status: 503,
        json: { code: 503, msg: '服务不可用', data: null },
      })
    return route.fulfill({
      json: { code: 200, msg: 'ok', data: [{ id: 5, name: '审计' }] },
    })
  })
  await page.goto('/system/user')
  await button(page, '编辑').click()
  const dialog = page.getByRole('dialog')
  await dialog.getByLabel('昵称').fill('新昵称')
  await expect(dialog.getByRole('button', { name: '保存' })).toBeDisabled()
  unavailable = false
  await dialog.getByRole('button', { name: '重试' }).click()
  await expect(dialog.getByText('运营', { exact: true })).toHaveAttribute(
    'aria-disabled',
    'true',
  )
  await expect(dialog.getByLabel('昵称')).toHaveValue('新昵称')
  await save(page)
  expect(writes[0]).toMatchObject({
    method: 'PUT',
    path: '/sys/users/2',
    data: { nickname: '新昵称', role_ids: [4], dept_id: 7 },
  })
})

test('大整数 ID 和前导零保留原值，父级查询不会传给字典项接口', async ({
  page,
}) => {
  const { writes } = await backend(page)
  const id = '9012345678901234567'
  const calls: URL[] = []
  await page.route(`**/api/v1/sys/dict-types/${id}`, (route) =>
    route.fulfill({ json: { code: 200, msg: 'ok', data: { name: '渠道' } } }),
  )
  await page.route('**/api/v1/sys/dict-datas?*', (route) => {
    calls.push(new URL(route.request().url()))
    return route.fallback()
  })
  await page.goto(
    `/plugins/dict?type_id=${id}&code=0019&fromSize=50&other=ignored`,
  )
  await button(page, '新增字典项').click()
  const dialog = page.getByRole('dialog')
  await dialog.getByLabel('标签').fill('渠道编号')
  await dialog.getByLabel('值', { exact: true }).fill('0007')
  await save(page)
  expect(writes[0].data).toMatchObject({ type_id: id, value: '0007' })
  expect(calls.length).toBeGreaterThan(0)
  for (const call of calls)
    expect(Object.fromEntries(call.searchParams)).toEqual({
      page: '1',
      size: '20',
      type_id: id,
    })
  await button(page, '数据字典').click()
  await expect(page.getByRole('searchbox', { name: '字典编码' })).toHaveValue(
    '0019',
  )
  await expect(page.getByLabel('每页条数')).toHaveValue('50')
})

test('编辑部门排除自身与下级，用户选项仍包含完整树', async ({ page }) => {
  const { replies, writes } = await backend(page)
  replies['/sys/depts'] = [
    {
      ...dept,
      children: [{ id: 8, parent_id: 7, name: '测试组', status: 1, sort: 0 }],
    },
  ]
  await page.goto('/system/dept')
  const root = page.getByRole('row').filter({ hasText: '研发部' })
  await root.getByRole('button', { name: '编辑' }).click()
  const dialog = page.getByRole('dialog')
  await dialog.getByLabel('上级部门').click()
  await expect(page.getByText('无匹配项')).toBeVisible()
  await expect(page.getByRole('option')).toHaveCount(0)
  await page.keyboard.press('Escape')
  await dialog.getByLabel('部门名称').fill('研发中心')
  await save(page)
  expect(writes[0]).toMatchObject({
    path: '/sys/depts/7',
    method: 'PUT',
    data: { parent_id: null, name: '研发中心' },
  })
  await page
    .getByRole('navigation', { name: '主导航' })
    .locator('[href="/system/user"]')
    .click()
  await page
    .getByRole('row')
    .filter({ hasText: 'alice' })
    .getByRole('button', { name: '编辑' })
    .click()
  await choose(page, '所属部门', '测试组')
  await save(page)
  expect(writes[1]).toMatchObject({
    path: '/sys/users/2',
    data: { dept_id: 8, role_ids: [4] },
  })
})
test('编辑菜单时排除下级，新增按钮只提交按钮字段', async ({ page }) => {
  const { writes } = await backend(page)
  await page.goto('/system/menu')
  const row = page.getByRole('row').filter({ hasText: '管理' })
  await row.getByRole('button', { name: '编辑' }).click()
  const dialog = page.getByRole('dialog')
  await dialog.getByLabel('上级菜单').click()
  await expect(page.getByText('无匹配项')).toBeVisible()
  await expect(page.getByRole('option')).toHaveCount(0)
  await page.keyboard.press('Escape')
  await dialog.getByRole('button', { name: '取消' }).click()
  await row.getByRole('button', { name: '新增下级' }).click()
  await expect(dialog.getByLabel('上级菜单')).toHaveValue('管理')
  await dialog.getByLabel('菜单标题').fill('导出')
  await dialog.getByLabel('菜单名称').fill('Export')
  await dialog.getByLabel('路由地址').fill('/unused')
  await dialog.getByLabel('类型').selectOption('2')
  await dialog.getByLabel('权限码').fill('sys:user:export')
  await expect(dialog.getByLabel('路由地址')).toHaveCount(0)
  await save(page)
  expect(writes).toMatchObject([
    {
      path: '/sys/menus',
      method: 'POST',
      data: {
        title: '导出',
        parent_id: 10,
        type: 2,
        perms: 'sys:user:export',
        path: null,
        display: 0,
        cache: 0,
      },
    },
  ])
})
test('窄屏可移除长名称范围，保留其他已授予的编号', async ({ page }) => {
  const { writes, replies } = await backend(page)
  const name = '跨区域运营与售后服务数据查阅和部门审批管理员'
  replies['/sys/data-scopes/all'] = [{ id: 3, name }]
  await page.setViewportSize({ width: 320, height: 720 })
  await page.goto('/system/role')
  await button(page, '范围授权').click()
  const dialog = page.getByRole('dialog')
  const remove = dialog.getByRole('button', { name: `移除${name}` })
  await expect(remove).toBeInViewport()
  const chips = dialog.locator('[data-slot=combobox-chips]')
  expect(await chips.evaluate((el) => el.scrollWidth - el.clientWidth)).toBe(0)
  await remove.click()
  await save(page)
  expect(writes).toMatchObject([
    { path: '/sys/roles/4/scopes', method: 'PUT', data: { scope_ids: [17] } },
  ])
})
test('撤销任务按任务 ID，删除记录只使用筛选后选中的主键', async ({ page }) => {
  const { writes } = await backend(page)
  await page.goto('/scheduler/record')
  const revoke = page.locator('tbody').getByRole('button', { name: '撤销' })
  await expect(revoke).toHaveCount(2)
  await expect(revoke.first()).toBeEnabled()
  await expect(revoke.last()).toBeEnabled()
  await revoke.last().click()
  await expect(page.getByRole('alertdialog')).toContainText('abcd-2')
  await page
    .getByRole('alertdialog')
    .getByRole('button', { name: '取消' })
    .click()
  await expect(page.getByRole('alertdialog')).toHaveCount(0)
  expect(writes).toHaveLength(0)
  await revoke.first().click()
  const confirm = page.getByRole('alertdialog')
  await confirm.getByRole('button', { name: '撤销' }).click()
  await expect.poll(() => writes.length).toBe(1)
  await page.getByLabel('选择记录 41').check()
  await page.getByLabel('本页状态').selectOption('SUCCESS')
  await expect(button(page, '删除所选')).toHaveCount(0)
  await expect(page.getByRole('row')).toHaveCount(2)
  await page.getByLabel('全选本页').check()
  await button(page, '删除所选').click()
  await confirm.getByRole('button', { name: '删除所选' }).click()
  await expect.poll(() => writes.length).toBe(2)
  expect(writes).toMatchObject([
    { path: '/tasks/abcd-1/cancel', method: 'DELETE' },
    { path: '/task-results', method: 'DELETE', data: { pks: [42] } },
  ])
})
test('离线会话仍可撤销，取消确认时不请求后端', async ({ page }) => {
  const { writes } = await backend(page)
  await page.goto('/log/online')
  await button(page, '撤销会话').click()
  const confirm = page.getByRole('alertdialog')
  await confirm.getByRole('button', { name: '取消' }).click()
  await expect(confirm).toBeHidden()
  expect(writes).toHaveLength(0)
  await button(page, '撤销会话').click()
  await confirm.getByRole('button', { name: '撤销会话' }).click()
  await expect.poll(() => writes.length).toBe(1)
  expect(writes[0]).toMatchObject({
    method: 'DELETE',
    path: '/monitors/sessions/7?session_uuid=older-session',
  })
})
test('配置列表遮住敏感值，开关编辑沿用后端值类型', async ({ page }) => {
  const { replies, writes } = await backend(page)
  replies['/sys/configs'] = result([
    {
      id: 9,
      name: '登录验证码',
      key: 'LOGIN_CAPTCHA_ENABLED',
      type: 'LOGIN',
      value: '0',
      is_frontend: false,
    },
    {
      id: 10,
      name: '邮箱密码',
      key: 'EMAIL_PASSWORD',
      type: 'EMAIL',
      is_frontend: false,
      value: 'do-not-display',
    },
  ])
  await page.goto('/plugins/config')
  const row = page.getByRole('row').filter({ hasText: '登录验证码' })
  await expect(row).toContainText('关闭')
  await expect(page.getByRole('table')).not.toContainText('do-not-display')
  await expect(page.getByTitle('do-not-display')).toHaveCount(0)
  await row.getByRole('button', { name: '编辑' }).click()
  await page.getByRole('dialog').getByLabel('参数值').selectOption('1')
  await save(page)
  expect(writes[0]).toMatchObject({
    path: '/sys/configs/9',
    method: 'PUT',
    data: { key: 'LOGIN_CAPTCHA_ENABLED', value: '1', type: 'LOGIN' },
  })
})

test('树形展开独立于列顺序，操作列始终在末尾', async ({ page }) => {
  await backend(page)
  await page.goto('/system/menu')
  await expect(page.getByText('成员', { exact: true })).toBeVisible()
  await button(page, '收起管理').click()
  await expect(page.getByText('成员', { exact: true })).toHaveCount(0)
  await button(page, '列设置').click()
  const handle = button(page, '移动类型列')
  await handle.press('Space')
  await handle.press('ArrowUp')
  await handle.press('Space')
  await expect(page.locator('thead th').first()).toHaveText('类型')
  await page.keyboard.press('Escape')
  await expect(page.locator('thead th').first()).toHaveText('类型')
  await expect(page.locator('thead th').last()).toHaveText('操作')
  await button(page, '展开管理').click()
  await expect(page.getByText('成员', { exact: true })).toBeVisible()
})
test('角色表查询保留列设置，支持合法分页和本页排序', async ({ page }) => {
  const { replies } = await backend(page)
  replies['/sys/roles'] = result([
    role,
    { id: 8, name: 'A', status: 0, is_filter_scopes: true },
  ])
  await page.goto('/system/role?size=200')
  await expect(page.getByLabel('每页条数')).toHaveValue('200')
  await button(page, '按角色名称对本页排序').click()
  await expect(page.locator('tbody tr').first()).toContainText('A')
  await button(page, '列设置').click()
  await page.getByRole('checkbox', { name: '备注' }).click()
  await page.keyboard.press('Escape')
  await page.getByRole('searchbox', { name: '角色名称' }).fill('运营')
  await button(page, '查询').click()
  await expect(page.locator('thead th').first()).not.toHaveAttribute(
    'aria-sort',
    /.+/,
  )
  await expect(page.getByRole('columnheader', { name: '备注' })).toHaveCount(0)
})

test('用户重置密码直接可用且仅提交一次，危险操作保留确认和取消边界', async ({
  page,
}) => {
  const { writes } = await backend(page)
  await page.goto('/system/user')
  await expect(button(page, 'alice 的更多操作')).toHaveCount(0)
  await button(page, '删除').click()
  await page
    .getByRole('alertdialog')
    .getByRole('button', { name: '取消' })
    .click()
  expect(writes).toHaveLength(0)
  await button(page, '重置密码').click()
  await page.getByLabel('新密码', { exact: true }).fill('user-test-example')
  await save(page)
  expect(writes).toMatchObject([
    { path: '/sys/users/2/password', method: 'PUT' },
  ])
  await page.goto('/scheduler/manage')
  await button(page, '更多操作').click()
  await page.getByRole('menuitem', { name: '停用' }).click()
  await page
    .getByRole('alertdialog')
    .getByRole('button', { name: '停用' })
    .click()
  await expect.poll(() => writes[1]?.path).toBe('/schedulers/12/status')
  await page.goto('/system/plugin')
  await button(page, '卸载').click()
  await page
    .getByRole('alertdialog')
    .getByRole('button', { name: '取消' })
    .click()
  expect(writes).toHaveLength(2)
})

test('全量表按所有返回记录排序，切换表格后恢复独立列设置', async ({ page }) => {
  const { replies } = await backend(page)
  replies['/sys/plugins'] = ['Z', 'A'].map((name) => ({
    plugin: { name, summary: name, version: '1', enable: '1' },
  }))
  await page.goto('/system/plugin')
  await button(page, '按插件排序').click()
  await expect(
    page.locator('tbody tr').first().locator('td').first(),
  ).toHaveText('A')
  await button(page, '列设置').click()
  await page.getByRole('checkbox', { name: '状态' }).click()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('columnheader', { name: '状态' })).toHaveCount(0)
  await page
    .getByRole('navigation', { name: '主导航' })
    .getByRole('link', { name: '/log/online' })
    .click()
  await expect(page.getByRole('columnheader', { name: '状态' })).toBeVisible()
})

test('Redis 命令按调用次数排列，窄屏深色下可读，空统计显示空状态', async ({
  page,
}) => {
  const { replies } = await backend(page)
  const info = {
    redis_version: '8',
    redis_mode: 'standalone',
    role: 'master',
    tcp_port: '6379',
    uptime: '100',
    connected_clients: '4',
    keys_num: '5',
    used_memory_human: '1M',
    instantaneous_ops_per_sec: '42',
    total_commands_processed: '101',
    rejected_connections: '0',
  }
  replies['/monitors/redis'] = {
    info,
    stats: [
      { name: 'set', value: '1' },
      { name: 'get', value: '100' },
    ],
  }
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/monitor/redis')
  await button(page, '切换主题').click()
  await page.getByRole('menuitemradio', { name: '深色' }).click()
  const chart = page.getByLabel('Redis 命令调用次数')
  await expect(chart).toBeInViewport()
  await expect(
    chart.locator('text').filter({ hasText: /^(get|set)$/ }),
  ).toHaveText(['get', 'set'])
  await expect(chart.getByText('100', { exact: true })).toBeVisible()
  await chart.locator('.recharts-bar-rectangle path').first().hover()
  await expect(chart.getByText(/调用次数\s*:\s*100/)).toBeInViewport()
  replies['/monitors/redis'] = { info, stats: [] }
  await button(page, '刷新').click()
  await expect(page.getByText('暂无命令数据')).toBeVisible()
})
test('概览耗时取自最近操作，图表和行数一致', async ({ page }) => {
  const { replies } = await backend(page)
  replies['/logs/opera'] = result([
    {
      id: 1,
      title: '角色信息与跨部门业务数据访问权限调整',
      username: 'alice',
      opera_time: '2026-01-01 14:42:56',
      cost_time: 123,
      status: 1,
    },
    {
      id: 2,
      title: '用户信息',
      opera_time: '2026-01-01 14:42:55',
      cost_time: 67,
      status: 0,
    },
  ])
  await page.goto('/analytics')
  await expect(page.locator('tbody tr')).toHaveCount(2)
  const chart = page.getByLabel('最近操作耗时（毫秒）')
  const bars = chart.locator('.recharts-bar-rectangle')
  await expect(bars).toHaveCount(2)
  await bars.first().locator('path').hover()
  await expect(chart.getByText('2026-01-01 14:42:55 · 用户信息')).toBeVisible()
  await expect(chart.getByText(/耗时\s*:\s*67 ms/)).toBeVisible()
  await expect(page.getByText('失败', { exact: true })).toBeVisible()
  const item = page.locator('tbody tr').first()
  await expect(item).not.toContainText('alice')
  await page.setViewportSize({ width: 320, height: 720 })
  await expect(item.getByText('14:42:56')).toBeVisible()
  const content = page.locator('main > div').last()
  expect(await content.evaluate((el) => el.scrollWidth - el.clientWidth)).toBe(
    0,
  )
  await item.getByText(/角色信息/).click()
  await expect(page.getByRole('dialog')).toContainText('操作人：alice')
  await expect(page.getByRole('dialog')).toContainText(
    '角色信息与跨部门业务数据访问权限调整',
  )
})

test('日志详情按状态显示结果，说明按需显示，耗时与列表一致', async ({
  page,
}) => {
  const { replies } = await backend(page)
  replies['/logs/opera'] = result([
    {
      id: 1,
      title: '更新资料',
      username: 'sample',
      status: 0,
      msg: '操作未完成',
      opera_time: '2026-12-31 12:00:00',
      path: '/profile',
      method: 'PUT',
      code: '400',
      trace_id: 'abc',
      cost_time: 1234,
    },
  ])
  await page.goto('/log/login')
  await button(page, '详情').click()
  const dialog = page.getByRole('dialog')
  await expect(dialog.locator('dt:has-text("结果") + dd')).toHaveText('成功')
  await expect(dialog.getByText('说明', { exact: true })).toHaveCount(0)
  await page.goto('/log/opera')
  await expect(page.locator('tbody')).toContainText('1.23 s')
  await button(page, '详情').click()
  await expect(dialog.locator('dt:has-text("结果") + dd')).toHaveText('失败')
  await expect(dialog.locator('dt:has-text("说明") + dd')).toHaveText(
    '操作未完成',
  )
  await expect(dialog.locator('dt:has-text("耗时") + dd')).toHaveText('1.23 s')
})

test('邮箱验证码和保存使用当前输入，取消不提交', async ({ page }) => {
  const { writes } = await backend(page)
  await page.goto('/profile')
  await button(page, '修改邮箱').click()
  const modal = page.getByRole('dialog')
  await modal.getByLabel('新邮箱').fill('test@example.org')
  await button(page, '发送验证码').click()
  await expect(page.getByText('验证码已发送')).toBeVisible()
  await modal.getByLabel('验证码', { exact: true }).fill('007163')
  await save(page)
  expect(writes).toMatchObject([
    { path: '/emails/captcha', data: { recipients: 'test@example.org' } },
    {
      path: '/sys/users/me/email',
      data: { email: 'test@example.org', captcha: '007163' },
    },
  ])
  await button(page, '修改邮箱').click()
  await button(page, '取消').click()
  expect(writes).toHaveLength(2)
})
test('插件安装按来源使用 Git 参数或 ZIP 文件', async ({ page }) => {
  await backend(page)
  const requests: { url: URL; body: string }[] = []
  await page.route('**/sys/plugins?*', (route) => {
    const req = route.request()
    requests.push({ url: new URL(req.url()), body: req.postData() ?? '' })
    return route.fulfill({
      json: { code: 200, msg: '安装完成，重启后生效', data: null },
    })
  })
  await page.goto('/system/plugin')
  const modal = page.getByRole('dialog')
  await button(page, '安装插件').click()
  await modal.getByLabel('来源').selectOption('git')
  await modal.getByLabel('仓库地址').fill('https://example.org/project.git')
  await button(page, '安装').click()
  await expect(modal).toBeHidden()
  await expect(page.getByText('安装完成，重启后生效')).toBeVisible()
  expect(requests[0].url.searchParams.get('repo_url')).toBe(
    'https://example.org/project.git',
  )
  expect(requests[0].url.searchParams.get('type')).toBe('git')
  await button(page, '安装插件').click()
  await modal.getByLabel('插件包').setInputFiles({
    name: 'demo.zip',
    mimeType: 'application/zip',
    buffer: Buffer.from('fixture'),
  })
  await button(page, '安装').click()
  await expect(modal).toBeHidden()
  expect(requests[1].url.searchParams.get('type')).toBe('zip')
  expect(requests[1].body).toContain('filename="demo.zip"')
})

test('省略排序和调度选项时使用接口默认值，已返回的零值保留', async ({
  page,
}) => {
  const { replies } = await backend(page)
  replies['/sys/depts'] = [{ id: 7, name: '研发部', status: 1 }]
  replies['/sys/menus'] = [
    {
      id: 10,
      title: '管理',
      name: 'System',
      type: 0,
      status: 1,
      display: 1,
      cache: 0,
    },
  ]
  replies['/schedulers'] = result([
    {
      id: 12,
      name: '同步',
      type: 1,
      task: 'sync',
      status: 1,
      total_run_count: 0,
    },
  ])
  await page.goto('/system/dept')
  const department = page.locator('tbody tr').first().locator('td')
  await expect(department.nth(1)).toHaveText('—')
  await expect(department.nth(4)).toHaveText('0')
  await page.goto('/system/menu')
  await expect(
    page.locator('tbody tr').first().locator('td').nth(4),
  ).toHaveText('0')
  await page.goto('/scheduler/manage')
  const task = page.locator('tbody tr').first().locator('td')
  await expect(task.nth(1)).toHaveText('Cron')
  await expect(task.nth(2)).toHaveText('* * * * *')
  await expect(task.nth(4)).toHaveText('0')
  await expect(task.nth(5)).toHaveText('—')
  await button(page, '编辑').click()
  await expect(
    page.getByRole('checkbox', { name: '仅执行一次' }),
  ).not.toBeChecked()
})
test('切换参数键保留未提交的值和开关编码', async ({ page }) => {
  const { writes } = await backend(page)
  await page.goto('/plugins/config')
  await button(page, '编辑').click()
  const form = page.getByRole('dialog')
  const key = form.getByLabel('参数键')
  const value = form.getByLabel('参数值')
  await value.selectOption('true')
  await key.fill('OTHER')
  await expect(value).toHaveValue('true')
  await value.fill('0')
  await key.fill('LOGIN_CAPTCHA_ENABLED')
  await expect(value).toHaveValue('0')
  await value.selectOption('1')
  await key.fill('OTHER')
  await expect(value).toHaveValue('1')
  await key.fill('LOGIN_CAPTCHA_ENABLED')
  await save(page)
  expect(writes[0].data).toMatchObject({
    key: 'LOGIN_CAPTCHA_ENABLED',
    value: '1',
  })
})

test('删除最后一页的唯一角色后回退到有效页并保留查询条件', async ({ page }) => {
  const { replies, writes } = await backend(page)
  replies['/sys/roles'] = { ...result([role]), total: 26, total_pages: 2 }
  await page.goto('/system/role?name=0007&size=25&page=2')
  await expect(page.getByLabel('跳转页码')).toHaveValue('2')
  await button(page, '删除').click()
  replies['/sys/roles'] = result([{ ...role, id: 8, name: '回退后的角色' }])
  await page
    .getByRole('alertdialog')
    .getByRole('button', { name: '删除', exact: true })
    .click()
  await expect(page.getByLabel('跳转页码')).toHaveValue('1')
  await expect(page.getByLabel('每页条数')).toHaveValue('25')
  await expect(page.getByRole('searchbox', { name: '角色名称' })).toHaveValue(
    '0007',
  )
  await expect(page.getByText('回退后的角色')).toBeVisible()
  expect(writes).toMatchObject([
    { path: '/sys/roles', method: 'DELETE', data: { pks: [4] } },
  ])
})

test('部门选项读取失败时不能提交，空选项不清空原有部门和角色', async ({
  page,
}) => {
  const { replies, writes } = await backend(page)
  replies['/sys/depts'] = []
  replies['/sys/roles/all'] = []
  let failed = true
  await page.route('**/api/v1/sys/depts', (route) =>
    failed ? route.abort() : route.fallback(),
  )
  await page.goto('/system/user')
  await button(page, '编辑').click()
  const dialog = page.getByRole('dialog')
  await dialog.getByLabel('昵称').fill('保留授权')
  await expect(dialog.getByRole('alert')).toBeVisible()
  await expect(button(page, '保存')).toBeDisabled()
  failed = false
  await dialog.getByRole('button', { name: '重试' }).click()
  await expect(dialog.getByLabel('所属部门')).toHaveValue('研发部')
  await expect(dialog.getByText('运营', { exact: true })).toHaveAttribute(
    'aria-disabled',
    'true',
  )
  await save(page)
  expect(writes).toMatchObject([
    {
      path: '/sys/users/2',
      data: { nickname: '保留授权', dept_id: 7, role_ids: [4] },
    },
  ])
})

test('插件下载识别 JSON 错误和 ZIP 文件，卸载展示服务端提示', async ({
  page,
}) => {
  await backend(page)
  let failed = true
  await page.route('**/sys/plugins/example', (route) => {
    if (route.request().method() === 'DELETE')
      return route.fulfill({
        json: { code: 200, msg: '插件已移除，请重新加载', data: null },
      })
    if (failed)
      return route.fulfill({
        status: 400,
        json: { code: 400, msg: '当前插件不可下载', data: null },
      })
    return route.fulfill({
      contentType: 'application/zip',
      body: Buffer.from('test-zip'),
    })
  })
  await page.goto('/system/plugin')
  const download = button(page, '下载')
  await download.click()
  await expect(page.getByText('当前插件不可下载')).toBeVisible()
  failed = false
  const file = page.waitForEvent('download')
  await download.click()
  expect((await file).suggestedFilename()).toBe('example.zip')
  await button(page, '卸载').click()
  await page
    .getByRole('alertdialog')
    .getByRole('button', { name: '卸载' })
    .click()
  await expect(page.getByText('插件已移除，请重新加载')).toBeVisible()
})

test('异常响应不展示校验器内部信息，重试后可以展示空结果', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  const { replies } = await backend(page)
  replies['/sys/roles'] = result([{ name: '字段残缺' }])
  await page.goto('/system/role')
  await expect(page.getByRole('alert')).toContainText(
    '返回的数据格式不正确，请刷新重试',
  )
  await expect(button(page, '重试')).toBeInViewport()
  replies['/sys/roles'] = { ...result([]), total_pages: 0 }
  await button(page, '重试').click()
  await expect(page.getByText('暂无数据')).toBeVisible()
  await expect(page.getByRole('navigation', { name: '分页' })).toHaveCount(0)
})

test('调度 JSON 错误留在字段，修正后按结构提交自由输入的任务', async ({
  page,
}) => {
  const { writes } = await backend(page)
  await page.goto('/scheduler/manage')
  await button(page, '新增任务').click()
  const modal = page.getByRole('dialog')
  await modal.getByLabel('名称', { exact: true }).fill('队列任务')
  await modal.getByLabel('任务', { exact: true }).fill('custom.task')
  await page.keyboard.press('Tab')
  const editor = modal.getByRole('textbox', { name: '位置参数' })
  await editor.click()
  await editor.press('Control+a')
  await page.keyboard.insertText('{}')
  await button(page, '保存').click()
  await expect(modal.getByRole('alert')).toHaveText('位置参数应为数组')
  expect(writes).toHaveLength(0)
  await editor.click()
  await editor.press('Control+a')
  await page.keyboard.insertText('[1, "007"]')
  await save(page)
  expect(writes).toMatchObject([
    {
      path: '/schedulers',
      data: { args: [1, '007'], kwargs: {}, task: 'custom.task' },
    },
  ])
})
test('菜单授权搜索保留祖先，取消父项同时撤销未显示的下级', async ({ page }) => {
  const { replies, writes } = await backend(page)
  replies['/sys/menus'] = [
    {
      ...menuFlags,
      id: 10,
      type: 0,
      name: 'System',
      title: '管理',
      children: [
        { ...menuFlags, id: 11, type: 1, name: 'Users', title: '成员' },
        { ...menuFlags, id: 12, type: 1, name: 'Guests', title: '访客' },
      ],
    },
  ]
  replies['/sys/roles/4/menus'] = [
    { id: 10, children: [{ id: 11 }, { id: 12 }] },
    { id: 90 },
  ]
  await page.goto('/system/role')
  await button(page, '菜单授权').click()
  const dialog = page.getByRole('dialog')
  await dialog.getByRole('searchbox').fill('成员')
  await dialog.getByRole('searchbox').press('Enter')
  await expect(dialog).toBeVisible()
  expect(writes).toHaveLength(0)
  await expect(dialog.getByLabel('成员')).toBeChecked()
  await expect(dialog.getByLabel('访客')).toHaveCount(0)
  await dialog.getByRole('checkbox', { name: '管理' }).uncheck()
  await save(page)
  expect(writes).toMatchObject([{ data: { menu_ids: [90] } }])
})
test('配置类型自动补全使用编码，支持列表以外的值', async ({ page }) => {
  await backend(page)
  await page.goto('/plugins/config')
  const type = page.getByRole('combobox', { name: '类型' })
  await type.fill('登录')
  await page.getByRole('option', { name: /LOGIN/ }).click()
  await button(page, '查询').click()
  await expect(page).toHaveURL(/type=LOGIN/)
  await type.fill('CUSTOM')
  await type.press('Tab')
  await button(page, '查询').click()
  await expect(page).toHaveURL(/type=CUSTOM/)
})
test('用户筛选按部门 ID 查询，重置后清空选择', async ({ page }) => {
  await backend(page)
  await page.goto('/system/user')
  const dept = page.getByRole('combobox', { name: '部门' })
  await dept.fill('研发')
  await page.getByRole('option', { name: '研发部' }).click()
  await button(page, '查询').click()
  await expect(dept).toHaveValue('研发部')
  await expect
    .poll(() => new URL(page.url()).searchParams.get('dept'))
    .toMatch(/7/)
  await button(page, '重置').click()
  await expect(dept).toHaveValue('')
})

test('部门读取失败可以单独重试，并保留已选条件和未提交输入', async ({
  page,
}) => {
  const { reads, writes } = await backend(page)
  await page.route('**/api/v1/sys/depts', (route) => route.abort(), {
    times: 1,
  })
  const users = page.waitForRequest(
    (req) => new URL(req.url()).pathname === '/api/v1/sys/users',
  )
  await page.goto('/system/user?dept=7')
  expect(new URL((await users).url()).searchParams.get('dept')).toBe('7')
  const committed = page.url()
  const username = page.getByRole('searchbox', { name: '用户名' })
  await username.fill('alice')
  await button(page, '部门加载失败，重试').click()
  const dept = page.getByRole('combobox', { name: '部门' })
  await expect(dept).toHaveValue('研发部')
  await expect(username).toHaveValue('alice')
  await button(page, '清除选择').click()
  await expect(dept).toHaveValue('')
  await button(page, '展开或收起选项').click()
  await expect(page.getByRole('option', { name: '研发部' })).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page).toHaveURL(committed)
  expect(reads.filter((path) => path === '/sys/users')).toHaveLength(1)
  expect(writes).toHaveLength(0)
})

test('用户表列设置固定用户名，拖动普通列后顺序与行内容一致', async ({
  page,
}) => {
  await backend(page)
  await page.goto('/system/user')
  await button(page, '列设置').click()
  const popover = page.getByRole('dialog', { name: '列设置' })
  await expect(popover.getByText('已固定')).toBeVisible()
  const handle = button(page, '移动部门列')
  const destination = button(page, '移动昵称列')
  const start = await handle.boundingBox(),
    end = await destination.boundingBox()
  if (!start || !end) throw Error('缺少排序手柄')
  await page.mouse.move(start.x + 10, start.y + 10)
  await page.mouse.down()
  await page.mouse.move(end.x + 10, end.y + 5, { steps: 12 })
  await page.mouse.up()
  await expect(page.locator('thead th').nth(1)).toHaveText('部门')
  await expect(page.locator('thead th').first()).toHaveText('用户名')
  await expect(page.locator('tbody td').nth(1)).toHaveText('研发部')
})
test('超出 JS 安全整数范围的接口主键按原值提交', async ({ page }) => {
  const { writes } = await backend(page)
  const id = '9223372036854775806'
  await page.route('**/sys/depts', (route) =>
    route.request().method() === 'GET'
      ? route.fulfill({
          contentType: 'application/json',
          body: `{"code":200,"msg":"ok","data":[{"id":${id},"name":"测试部","status":1,"sort":0}]}`,
        })
      : route.fallback(),
  )
  await page.goto('/system/dept')
  await button(page, '编辑').click()
  await page.getByRole('dialog').getByLabel('部门名称').fill('新部门')
  await save(page)
  expect(writes[0].path).toBe(`/sys/depts/${id}`)
})

test('未提交的部门和配置类型重置后不参与下一次查询', async ({ page }) => {
  await backend(page)
  for (const [path, field, q, label, key] of [
    ['/system/user', '部门', '研发', '研发部', 'dept'],
    ['/plugins/config', '类型', '登录', 'LOGIN', 'type'],
  ]) {
    await page.goto(path)
    const input = page.getByRole('combobox', { name: field, exact: true })
    await input.fill(q)
    await page.getByRole('option', { name: new RegExp(label) }).click()
    await button(page, '重置').click()
    await expect(input).toHaveValue('')
    await button(page, '查询').click()
    await expect(page).toHaveURL(/size=20/)
    expect(new URL(page.url()).searchParams.has(key)).toBe(false)
    await input.fill(q)
    await page.getByRole('option', { name: new RegExp(label) }).click()
    await button(page, '查询').click()
    await expect
      .poll(() => new URL(page.url()).searchParams.has(key))
      .toBe(true)
    await page.goBack()
    await expect(input).toHaveValue('')
    await page.goForward()
    await expect(input).toHaveValue(label)
  }
})
test('调度参数编辑与保存保留大整数和对应的字符串，系统切换实时更新编辑器', async ({
  page,
}) => {
  await backend(page)
  const n = '9223372036854775806'
  let body = ''
  await page.route('**/api/v1/schedulers**', async (route) => {
    const req = route.request()
    if (req.method() === 'GET')
      return route.fulfill({
        contentType: 'application/json',
        body: `{"code":200,"msg":"ok","data":{"items":[{"id":${n},"task":"sync","type":0,"one_off":false,"total_run_count":0,"name":"同步","status":1,"args":[${n},"${n}",true,null],"kwargs":{"nested":{"id":${n}}}}],"total":1,"total_pages":1}}`,
      })
    body = req.postData() ?? ''
    expect(new URL(req.url()).pathname).toBe(`/api/v1/schedulers/${n}`)
    return route.fulfill({ json: { code: 200, msg: 'ok', data: null } })
  })
  await page.emulateMedia({ colorScheme: 'light' })
  await page.goto('/scheduler/manage')
  await button(page, '切换主题').click()
  await page.getByRole('menuitemradio', { name: '跟随系统' }).click()
  await button(page, '编辑').click()
  const editor = page.getByRole('textbox', { name: '位置参数' })
  await expect(editor).toContainText(n)
  await page.emulateMedia({ colorScheme: 'dark' })
  await expect(page.locator('.cm-theme-dark')).toHaveCount(2)
  await editor.click()
  await editor.press('Control+a')
  await page.keyboard.insertText(`[${n},"${n}",false,null]`)
  await save(page)
  expect(body).toContain(`"args":[${n},"${n}",false,null]`)
  expect(body).toContain(`"nested":{"id":${n}}`)
})

test('中等宽度下状态徽标不被操作列遮住，表内滚动不挤出页面', async ({
  page,
}) => {
  await backend(page)
  await page.setViewportSize({ width: 1024, height: 800 })
  await page.goto('/log/login')
  const badge = page.locator('tbody').getByText('成功', { exact: true })
  const actions = page.locator('tbody tr').first().getByRole('cell').last()
  await expect(badge).toBeVisible()
  const box = await badge.boundingBox()
  const edge = await actions.boundingBox()
  if (!box || !edge) throw Error('缺少状态或操作列')
  expect(box.x + box.width).toBeLessThanOrEqual(edge.x)
  await expect(actions).not.toHaveCSS('position', 'sticky')
  const scroll = page.locator('[data-slot="table-container"]')
  expect(await scroll.evaluate((el) => el.scrollWidth - el.clientWidth)).toBe(0)
  await page.setViewportSize({ width: 320, height: 720 })
  await expect(button(page, '打开导航')).toBeVisible()
  expect(
    await page
      .locator('main > div')
      .last()
      .evaluate((el) => el.scrollWidth - el.clientWidth),
  ).toBe(0)
})
test('选择弹层先响应 Escape，角色移除按钮可用键盘操作', async ({ page }) => {
  const { writes } = await backend(page)
  await page.goto('/system/user')
  await button(page, '编辑').click()
  const dialog = page.getByRole('dialog')
  const input = dialog.getByLabel('所属部门')
  await input.click()
  await expect(page.getByRole('option', { name: '研发部' })).toBeVisible()
  await input.press('Escape')
  await expect(dialog).toBeVisible()
  await expect(page.getByRole('option')).toHaveCount(0)
  await dialog.getByRole('button', { name: '移除运营' }).press('Enter')
  await expect(dialog.getByRole('button', { name: '移除运营' })).toHaveCount(0)
  expect(writes).toHaveLength(0)
  await save(page)
  expect(writes[0].data).toMatchObject({ role_ids: [] })
})

test('用户行按操作对齐，当前账号不可删除', async ({ page }) => {
  const { replies, writes } = await backend(page)
  replies['/sys/users'] = result([
    {
      ...userFlags,
      id: 1,
      username: 'sample',
      nickname: '示例',
      roles: [],
      status: 1,
    },
    {
      ...userFlags,
      id: 2,
      username: 'alice',
      nickname: '小林',
      roles: [role],
      status: 1,
    },
  ])
  await page.goto('/system/user')
  const rows = page.locator('tbody tr')
  await expect(rows).toHaveCount(2)
  const selfDelete = rows.first().getByRole('button', { name: '删除' })
  await expect(selfDelete).toBeDisabled()
  await selfDelete.evaluate((button) =>
    (button as { click: () => void }).click(),
  )
  await expect(page.getByRole('alertdialog')).toHaveCount(0)
  await expect(rows.last().getByRole('button', { name: '删除' })).toBeVisible()
  for (const name of ['权限', '编辑', '重置密码', '删除']) {
    const controls = rows.getByRole('button', { name, exact: true })
    await expect(controls).toHaveCount(2)
    const positions = await controls.evaluateAll((nodes) =>
      nodes.map((n) => n.getBoundingClientRect().x),
    )
    expect(positions[0]).toBe(positions[1])
  }
  await rows.first().getByRole('button', { name: '重置密码' }).click()
  await expect(button(page, '重置并重新登录')).toBeVisible()
  await button(page, '取消').click()
  expect(writes).toHaveLength(0)
})

test('按钮类型保留禁用的新增下级，当前会话只能查看状态', async ({ page }) => {
  const { replies, writes } = await backend(page)
  replies['/sys/menus'] = [
    {
      ...menuFlags,
      id: 1,
      name: 'System',
      type: 0,
      title: '管理',
      children: [
        { ...menuFlags, id: 2, type: 2, name: 'Export', title: '导出' },
      ],
    },
  ]
  await page.goto('/system/menu')
  const add = page.locator('tbody').getByRole('button', { name: '新增下级' })
  await expect(add).toHaveCount(2)
  await expect(add.first()).toBeEnabled()
  await expect(add.last()).toBeDisabled()
  await add
    .last()
    .evaluate((button) => (button as { click: () => void }).click())
  await expect(page.getByRole('dialog')).toHaveCount(0)
  replies['/auth/refresh'] = {
    access_token: 'test',
    session_uuid: 'older-session',
  }
  await page.route('**/ws/**', (route) => route.abort())
  await page.goto('/log/online')
  const row = page.locator('tbody tr').first()
  await expect(row.getByRole('cell').last().getByRole('button')).toHaveCount(0)
  await expect(row.getByRole('cell').last()).toHaveText('当前会话')
  await expect(row.getByRole('cell').filter({ hasText: '离线' })).toHaveText(
    '离线',
  )
  expect(writes).toHaveLength(0)
})
test('无操作权限时隐藏入口，单一权限不显示更多菜单', async ({ page }) => {
  const { replies } = await backend(page, false)
  replies['/sys/users/me'] = {
    username: 'sample',
    nickname: '示例',
    is_superuser: false,
    is_staff: true,
    id: 1,
    roles: [],
    join_time: '2025-08-20',
  }
  replies['/auth/codes'] = ['sys:role:edit']
  await page.goto('/system/role')
  const actions = page.locator('tbody td').last()
  await expect(actions.getByRole('button')).toHaveCount(1)
  await expect(actions.getByRole('button', { name: '编辑' })).toBeVisible()
  await page.goto('/scheduler/record')
  await expect(
    page.locator('tbody tr').first().getByRole('button', { name: '详情' }),
  ).toBeVisible()
  await expect(
    page.locator('tbody').getByRole('button', { name: /撤销|删除|更多操作/ }),
  ).toHaveCount(0)
})

test('修改昵称只更新当前资料，不重新读取菜单和权限码', async ({ page }) => {
  const { reads, replies } = await backend(page)
  await page.goto('/profile')
  await button(page, '修改昵称').click()
  await page.getByRole('dialog').getByLabel('昵称').fill('新的显示名称')
  replies['/sys/users/me'] = {
    ...(replies['/sys/users/me'] as object),
    nickname: '新的显示名称',
  }
  await save(page)
  await expect(page.getByText('新的显示名称', { exact: true })).toBeVisible()
  expect(reads.filter((p) => p === '/sys/users/me')).toHaveLength(2)
  expect(reads.filter((p) => p === '/auth/codes')).toHaveLength(1)
  expect(reads.filter((p) => p === '/sys/menus/sidebar')).toHaveLength(1)
})

test('角色启停更新授权，返回用户页复用角色选项并重新获取部门树', async ({
  page,
}) => {
  const { replies, reads } = await backend(page)
  const nav = page.getByRole('navigation', { name: '主导航' })
  const dialog = page.getByRole('dialog')
  await page.goto('/system/user')
  await button(page, '新增用户').click()
  await expect(dialog.getByRole('button', { name: '保存' })).toBeEnabled()
  await dialog.getByRole('button', { name: '取消' }).click()
  await nav.locator('[href="/system/role"]').click()
  await button(page, '编辑').click()
  await dialog.getByLabel('状态', { exact: true }).selectOption('0')
  replies['/sys/depts'] = [{ ...dept, name: '可见部门' }]
  await save(page)
  await expect
    .poll(() => reads.filter((p) => p === '/auth/codes').length)
    .toBe(2)
  await expect
    .poll(() => reads.filter((p) => p === '/sys/menus/sidebar').length)
    .toBe(2)
  await nav.locator('[href="/system/user"]').click()
  await button(page, '新增用户').click()
  await dialog.getByLabel('所属部门').click()
  await expect(page.getByRole('option', { name: '可见部门' })).toBeVisible()
  expect(reads.filter((p) => p === '/sys/roles/all')).toHaveLength(1)
  expect(reads.filter((p) => p === '/sys/depts')).toHaveLength(2)
})

test('任务支持按名称检索，选择后使用任务编码', async ({ page }) => {
  const { replies } = await backend(page)
  replies['/tasks/registered'] = [{ name: '每日汇总', task: 'daily.summary' }]
  await page.goto('/scheduler/manage')
  await button(page, '新增任务').click()
  const task = page.getByRole('dialog').getByLabel('任务', { exact: true })
  await task.fill('汇总')
  await page.getByRole('option', { name: /每日汇总/ }).click()
  await expect(task).toHaveValue('daily.summary')
})

test('服务监控展示主机和磁盘数据，手动刷新只请求监控接口', async ({ page }) => {
  const { replies, reads } = await backend(page)
  const host = {
    cpu: { physical_num: 4, logical_num: 8, current_freq: 3000, usage: 23 },
    mem: { total: 16, used: 6, free: 10, usage: 37.5 },
    sys: { name: 'node-01', os: 'Linux', ip: '127.0.0.1', arch: 'x86_64' },
    disk: [
      {
        dir: '/data',
        device: 'vda',
        type: 'ext4',
        total: '100 GB',
        used: '23 GB',
        free: '77 GB',
        usage: '23%',
      },
    ],
    service: {
      name: 'FBA',
      version: '1',
      startup: '2026-01-01',
      elapsed: '1:00:00',
    },
  }
  replies['/monitors/server'] = host
  await page.goto('/monitor/server')
  await expect(page.getByText('node-01')).toBeVisible()
  await expect(
    page.getByRole('row').filter({ hasText: '/data' }),
  ).toContainText('vda')
  reads.length = 0
  host.cpu.current_freq = 2200
  await button(page, '刷新').click()
  await expect(page.getByText('2200 MHz')).toBeVisible()
  expect(reads).toEqual(['/monitors/server'])

  await page.route('**/api/v1/monitors/server', (route) => route.abort(), {
    times: 1,
  })
  await button(page, '刷新').click()
  await expect(page.getByRole('alert')).toBeVisible()
  await expect(page.getByText('2200 MHz')).toBeVisible()
  host.cpu.current_freq = 2400
  await button(page, '重试').click()
  await expect(page.getByText('2400 MHz')).toBeVisible()
  await expect(page.getByRole('alert')).toHaveCount(0)
})

test('菜单查询按已提交条件取数，重置后恢复完整菜单树', async ({ page }) => {
  const { replies } = await backend(page)
  await page.goto('/system/menu')
  const rows = page.locator('tbody tr')
  await expect(rows).toHaveCount(2)
  const title = page.getByRole('searchbox', { name: '菜单标题', exact: true })
  const status = page.getByLabel('筛选状态')
  await title.fill('成员')
  await status.selectOption('0')
  const tree = replies['/sys/menus']
  replies['/sys/menus'] = []
  const request = page.waitForRequest(
    (r) => new URL(r.url()).pathname === '/api/v1/sys/menus',
  )
  await button(page, '查询').click()
  expect(
    Object.fromEntries(new URL((await request).url()).searchParams),
  ).toEqual({ title: '成员', status: '0' })
  await expect(page.getByText('暂无数据')).toBeVisible()
  replies['/sys/menus'] = tree
  await button(page, '重置').click()
  await expect(rows).toHaveCount(2)
  await expect(title).toHaveValue('')
  await expect(status).toHaveValue('')
  await page.goBack()
  await expect(title).toHaveValue('成员')
  await expect(status).toHaveValue('0')
  await page.goForward()
  await expect(title).toHaveValue('')
  await expect(status).toHaveValue('')
})

test('角色未授权菜单、范围未关联规则时可打开编辑，空项不影响已有规则', async ({
  page,
}) => {
  const { replies, writes } = await backend(page)
  replies['/sys/roles'] = result([{ id: 4, name: '运营', status: 1 }])
  replies['/sys/roles/4/menus'] = null
  await page.goto('/system/role')
  await expect(page.getByRole('cell', { name: '开启' })).toBeVisible()
  await button(page, '菜单授权').click()
  const dialog = page.getByRole('dialog')
  await expect(dialog.getByRole('checkbox', { name: '管理' })).not.toBeChecked()
  await button(page, '取消').click()

  replies['/sys/data-scopes/3/rules'] = { id: 3, name: '全部部门', status: 1 }
  await page.goto('/system/data-scope')
  await button(page, '关联规则').click()
  await expect(dialog.getByRole('combobox')).toBeVisible()
  await expect(
    dialog.getByRole('button', { name: '移除部门规则' }),
  ).toHaveCount(0)
  await button(page, '取消').click()
  replies['/sys/data-scopes/3/rules'] = { rules: [null, { id: 5 }] }
  await page.reload()
  await button(page, '关联规则').click()
  await expect(
    dialog.getByRole('button', { name: '移除部门规则' }),
  ).toBeVisible()
  await save(page)
  expect(writes).toMatchObject([
    { path: '/sys/data-scopes/3/rules', data: { rule_ids: [5] } },
  ])
})

test('插件变更状态读取失败时保留列表，重试只刷新变更状态', async ({ page }) => {
  const { replies, reads } = await backend(page)
  replies['/sys/plugins/changed'] = true
  await page.route('**/api/v1/sys/plugins/changed', (route) => route.abort(), {
    times: 1,
  })
  await page.goto('/system/plugin')
  await expect(page.locator('tbody')).toContainText('example')
  await expect(page.getByRole('alert')).toContainText('无法读取插件变更状态')
  await button(page, '重试').click()
  await expect(page.getByText('插件有变更，请重启后端服务。')).toBeVisible()
  expect(reads.filter((path) => path === '/sys/plugins')).toHaveLength(1)
})

test('在线和当前会话使用同一行高，设备信息可独立切换', async ({ page }) => {
  const { replies, writes } = await backend(page)
  const session = {
    id: 1,
    username: 'sample',
    nickname: '示例',
    browser: 'Chrome',
    os: 'Windows',
    device: 'PC',
    ip: '127.0.0.1',
    status: 1,
    last_login_time: '2026-12-31T17:08:09+08:00',
    expire_time: '2027-01-01 08:00:00',
  }
  replies['/monitors/sessions'] = [
    { ...session, session_uuid: 'test-session-id' },
    { ...session, session_uuid: 'other' },
  ]
  await page.setViewportSize({ width: 390, height: 800 })
  await page.goto('/log/online')
  const rows = page.locator('tbody tr')
  await expect(rows).toHaveCount(2)
  await expect(rows.first().locator('td').last()).toHaveText('当前会话')
  await expect(
    rows.last().getByRole('button', { name: '强制下线' }),
  ).toBeEnabled()
  await expect(rows.first().getByText('在线', { exact: true })).toBeVisible()
  await expect(rows.first().locator('time')).toHaveText('2026-12-31 17:08:09')
  await expect(rows.first().locator('time')).toHaveCSS('white-space', 'nowrap')
  const heights = await rows.evaluateAll((nodes) =>
    nodes.map((n) => n.clientHeight),
  )
  expect(heights[0]).toBe(heights[1])
  await button(page, '列设置').click()
  for (const name of ['操作系统', '设备', '过期时间']) {
    const checkbox = page.getByRole('checkbox', { name, exact: true })
    await expect(checkbox).not.toBeChecked()
    await checkbox.click()
  }
  await page.keyboard.press('Escape')
  await expect(rows.first().getByText('PC', { exact: true })).toBeVisible()
  await expect(rows.first().getByText('Windows')).toBeVisible()
  expect(writes).toHaveLength(0)
})

test('只读账号查看定时任务详情不加载编辑选项或写入', async ({ page }) => {
  const { replies, writes, reads } = await backend(page, false)
  replies['/schedulers'] = result([
    {
      id: 9,
      task: 'daily.rollup',
      type: 1,
      crontab: '0 8 * * 1-5',
      name: '汇总',
      status: 1,
      total_run_count: 0,
      one_off: true,
      args: ['0007'],
      kwargs: { m: 0 },
      queue: 'events',
      expire_seconds: 0,
    },
  ])
  await page.setViewportSize({ width: 320, height: 720 })
  await page.goto('/scheduler/manage')
  const row = page.locator('tbody tr')
  await expect(row).toContainText('0 8 * * 1-5')
  await expect(row).not.toContainText('星期')
  await expect(row.locator('td').last().getByRole('button')).toHaveCount(1)
  const before = reads.slice()
  await button(page, '详情').click()
  const sheet = page.getByRole('dialog', { name: '任务详情' })
  for (const value of [
    'daily.rollup',
    '0 8 * * 1-5',
    '星期一至星期五',
    '0 秒',
    '0007',
    '"m": 0',
    'events',
  ])
    await expect(sheet).toContainText(value)
  await page.keyboard.press('Escape')
  await expect(sheet).toBeHidden()
  expect(reads).toEqual(before)
  expect(writes).toHaveLength(0)
})

test('单项执行权限直接操作，多项菜单取消后不提交', async ({ page }) => {
  const { replies, writes } = await backend(page, false)
  replies['/sys/users/me'] = {
    ...(replies['/sys/users/me'] as object),
    is_staff: true,
  }
  replies['/auth/codes'] = ['sys:task:exec']
  await page.goto('/scheduler/manage')
  await expect(button(page, '立即执行')).toBeEnabled()
  await expect(button(page, '更多操作')).toHaveCount(0)
  await expect(button(page, '编辑')).toHaveCount(0)
  replies['/auth/codes'] = ['sys:task:exec', 'sys:task:del']
  await page.reload()
  await button(page, '更多操作').press('Enter')
  await expect(page.getByRole('menuitem')).toHaveCount(2)
  await page.getByRole('menuitem', { name: '删除' }).click()
  await page
    .getByRole('alertdialog')
    .getByRole('button', { name: '取消' })
    .click()
  await expect(button(page, '更多操作')).toBeFocused()
  expect(writes).toHaveLength(0)
})

test('数据规则展示原始值和编码，编辑保留操作符和变量', async ({ page }) => {
  const { replies, writes } = await backend(page)
  const key = `\${dept_id}`
  const value = `${key},0007`
  const input = {
    name: '所属部门',
    model: 'User',
    column: 'id',
    operator: 1,
    expression: 7,
    value,
  }
  replies['/sys/data-rules'] = result([{ id: 1, ...input }])
  replies['/sys/data-rules/value-template-variables'] = [
    { key, comment: '当前用户部门 ID' },
  ]
  await page.goto('/system/data-rule')
  const row = page.locator('tbody tr')
  await expect(row.locator('td')).toHaveText([
    '所属部门',
    'OR',
    '用户',
    '编号',
    'NOT IN',
    value,
    '编辑',
  ])
  await row.getByText('用户', { exact: true }).click()
  await expect(page.getByRole('dialog')).toContainText('User')
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog')).toBeHidden()
  await row.getByText(value, { exact: true }).click()
  await expect(page.getByRole('dialog')).toContainText('当前用户部门 ID')
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog')).toBeHidden()
  await button(page, '编辑').click()
  await expect(page.getByLabel('操作符', { exact: true })).toHaveValue('7')
  await expect(page.getByLabel('比较值', { exact: true })).toHaveValue(value)
  await save(page)
  expect(writes).toMatchObject([{ path: '/sys/data-rules/1', data: input }])
})

test('执行记录保留任务全名，详情区分空值、字符串和结构化参数', async ({
  page,
}) => {
  const { replies } = await backend(page)
  replies['/task-results'] = result(
    ['east', 'west'].map((region, index) => ({
      id: index + 1,
      name: `${region}.inventory.sync`,
      task_id: region,
      status: 'SUCCESS',
      args: null,
      kwargs: { retry: false },
      result: '已完成',
    })),
  )
  await page.goto('/scheduler/record')
  const rows = page.locator('tbody tr')
  await expect(rows.first()).toContainText('east.inventory.sync')
  await expect(rows.last()).toContainText('west.inventory.sync')
  await rows.first().getByRole('button', { name: '详情' }).click()
  const details = page.getByRole('dialog')
  await expect(details.locator('dt:has-text("位置参数") + dd')).toHaveText('—')
  await expect(details.locator('pre')).toContainText('"retry": false')
  await expect(details.locator('dt:has-text("结果") + dd')).toHaveText('已完成')
})

test('悬停只准备页面代码，确认导航后列表和代码并行加载', async ({ page }) => {
  const { reads } = await backend(page)
  await page.goto('/workspace')
  const link = page.locator('a[href="/system/user"]').first()
  const listCalls = () => reads.filter((path) => path === '/sys/users')
  let release!: () => void
  const pending = new Promise<void>((resolve) => {
    release = resolve
  })
  const chunk = '**/assets/_admin.system.user-*.js'
  await page.route(chunk, async (route) => {
    await pending
    await route.continue()
  })
  try {
    await Promise.all([page.waitForRequest(chunk), link.hover()])
    expect(listCalls()).toHaveLength(0)
    await link.click()
    await expect.poll(listCalls).toHaveLength(1)
    await expect(page.getByRole('heading', { name: '用户管理' })).toHaveCount(0)
  } finally {
    release()
  }
  await expect(page.locator('tbody')).toContainText('alice')
  expect(listCalls()).toHaveLength(1)
})

test('慢请求被后续导航取代，目标页预取失败只由用户重试', async ({ page }) => {
  const { replies, reads } = await backend(page)
  replies['/sys/roles'] = result([{ id: 4 }])
  let release!: () => void
  const pending = new Promise<void>((resolve) => {
    release = resolve
  })
  await page.route('**/api/v1/sys/users?*', async (route) => {
    await pending
    await route.fallback()
  })
  await page.goto('/workspace')
  const sidebar = page.getByRole('navigation', { name: '主导航' })
  const usersLoaded = page.waitForResponse('**/api/v1/sys/users?*')
  try {
    await Promise.all([
      page.waitForRequest('**/api/v1/sys/users?*'),
      sidebar.locator('a[href="/system/user"]').click(),
    ])
    await sidebar.locator('a[href="/system/role"]').click()
    await expect(page.getByRole('alert')).toContainText('返回的数据格式不正确')
    expect(reads.filter((path) => path === '/sys/roles')).toHaveLength(1)
  } finally {
    release()
  }
  await usersLoaded
  replies['/sys/roles'] = result([role])
  await button(page, '重试').click()
  await expect(page.locator('tbody')).toContainText('运营')
  await expect(page).toHaveURL('/system/role')
  expect(reads.filter((path) => path === '/sys/roles')).toHaveLength(2)
})

test('在线用户刷新被拒绝后撤下旧记录和操作，重新读取成功才恢复', async ({
  page,
}) => {
  await backend(page)
  await page.goto('/log/online')
  const rows = page.locator('tbody')
  const action = rows.getByRole('button', { name: '撤销会话' })
  await expect(action).toBeEnabled()
  await page.route(
    '**/api/v1/monitors/sessions*',
    (route) =>
      route.fulfill({
        status: 403,
        json: { code: 403, msg: '拒绝访问', data: null },
      }),
    { times: 1 },
  )
  await button(page, '刷新').click()
  await expect(page.getByRole('alert')).toContainText('拒绝访问')
  await expect(rows).not.toContainText('sample')
  await expect(action).toHaveCount(0)

  await page.route('**/api/v1/monitors/sessions*', (route) => route.abort(), {
    times: 1,
  })
  await button(page, '重试').click()
  await expect(page.getByRole('alert')).toContainText('无法连接服务')
  await expect(rows).not.toContainText('sample')
  await expect(action).toHaveCount(0)

  await button(page, '重试').click()
  await expect(action).toBeEnabled()
  await expect(page.getByRole('alert')).toHaveCount(0)
})
