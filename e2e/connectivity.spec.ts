import { expect, type Page, test } from '@playwright/test'

const workspace = {
  id: 1,
  type: 1,
  path: '/workspace',
  component: '/dashboard/workspace/index',
  meta: { title: 'page.dashboard.workspace' },
}
const profile = {
  id: 2,
  type: 1,
  path: '/profile',
  component: '/_core/profile/index',
  meta: { title: 'page.menu.profile', hideInMenu: true },
}

async function stubSession(
  page: Page,
  menus: unknown[] = [workspace, profile],
) {
  const calls: string[] = []
  await page.route('**/api/v1/**', async (route) => {
    const req = route.request()
    const path = new URL(req.url()).pathname.slice('/api/v1'.length)
    calls.push(path)
    const ok = (data: unknown) =>
      route.fulfill({ json: { code: 200, msg: '请求成功', data } })
    switch (path) {
      case '/auth/captcha':
        return ok({ is_enabled: false, uuid: 'demo', image: '' })
      case '/auth/login':
        expect(Object.keys(req.postDataJSON()).sort()).toEqual([
          'password',
          'username',
        ])
        return ok({
          access_token: 'test-login',
          session_uuid: 'test-session-id',
        })
      case '/auth/refresh':
        return ok({
          access_token: 'test-refresh',
          session_uuid: 'test-session-id',
        })
    }
    expect(req.headers().authorization).toMatch(/^Bearer test-(login|refresh)$/)
    switch (path) {
      case '/sys/users/me':
        return ok({
          id: 1,
          is_staff: false,
          username: 'sample',
          nickname: '测试用户',
          roles: ['测试角色'],
          is_superuser: false,
          join_time: '2026-01-01',
          dept: null,
        })
      case '/sys/menus/sidebar':
        return ok(menus)
      case '/auth/codes':
        return ok(['sys:user:edit'])
      case '/oauth2/me/bindings':
        return ok([])
      case '/auth/logout':
        return ok(null)
      default:
        throw new Error(`未预期的接口 ${path}`)
    }
  })
  return calls
}

async function signIn(page: Page, url = '/') {
  await page.goto(url)
  await page.getByLabel('用户名').fill('sample')
  await page.getByLabel('密码', { exact: true }).fill('demo-password')
  await page.getByRole('button', { name: '登录', exact: true }).click()
}

test('服务不可用仍可打开登录页，未知地址可以返回', async ({ page }) => {
  await page.route('**/api/v1/**', (route) => route.abort())
  await page.goto('/missing-page')
  await expect(page.getByRole('heading')).toHaveText('页面不存在')
  await page.getByRole('link', { name: '返回首页' }).click()
  await expect(page.getByRole('alert')).toContainText('无法连接登录服务')
  await stubSession(page)
  await page.getByRole('button', { name: '重试' }).click()
  await expect(
    page.getByRole('button', { name: '登录', exact: true }),
  ).toBeEnabled()
})

test('登录、页签、刷新恢复和退出', async ({ page }) => {
  const calls = await stubSession(page)
  await signIn(page, '/profile')
  await expect(page.getByRole('heading', { name: '个人资料' })).toBeVisible()
  await page.getByRole('button', { name: '关闭个人中心' }).click()
  await expect(page).toHaveURL('/workspace')
  await expect(page.getByRole('button', { name: '关闭个人中心' })).toHaveCount(
    0,
  )
  await page.reload()
  await expect(
    page.getByRole('heading', { name: '你好，测试用户' }),
  ).toBeVisible()
  expect(calls.filter((p) => p === '/auth/refresh')).toHaveLength(1)
  await page.getByRole('button', { name: '账户菜单' }).click()
  await page.getByRole('menuitem', { name: '退出登录' }).click()
  await expect(page.getByLabel('用户名')).toBeVisible()
  await page.goto('/workspace')
  await expect(page.getByLabel('用户名')).toBeVisible()
  expect(calls.filter((p) => p === '/auth/refresh')).toHaveLength(1)
  expect(calls).toContain('/auth/logout')
})

test('未授权的个人中心没有可访问入口，直接访问时拒绝', async ({ page }) => {
  await stubSession(page, [workspace])
  await signIn(page, '/profile')
  await expect(page.getByRole('heading')).toHaveText('没有访问权限')
  await page.getByRole('link', { name: '前往工作台' }).click()
  await page.getByRole('button', { name: '账户菜单' }).click()
  await expect(page.getByRole('menuitem', { name: '个人中心' })).toHaveCount(0)
})

test('读取账户遇到 401 仅续期一次，不重复提交登录', async ({ page }) => {
  const calls = await stubSession(page)
  await page.route('**/api/v1/sys/users/me', (route) => {
    if (route.request().headers().authorization === 'Bearer test-refresh')
      return route.fallback()
    return route.fulfill({
      status: 401,
      json: { code: 401, msg: '令牌已过期', data: null },
    })
  })
  await signIn(page)
  await expect(page.getByRole('button', { name: '账户菜单' })).toBeVisible()
  expect(calls.filter((path) => path === '/auth/refresh')).toHaveLength(1)
  expect(calls.filter((path) => path === '/auth/login')).toHaveLength(1)
})

test('窄屏导航、系统主题、退出后回退', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.emulateMedia({ colorScheme: 'dark' })
  await stubSession(page)
  await signIn(page)
  await page.getByRole('button', { name: '打开导航' }).click()
  await expect(
    page.getByRole('dialog').getByRole('link', { name: '工作台' }),
  ).toBeVisible()
  await page.keyboard.press('Escape')
  await page.getByRole('button', { name: '切换主题' }).click()
  await page.getByRole('menuitemradio', { name: '跟随系统' }).click()
  await expect(page.locator('html')).toHaveClass(/dark/)
  await page.emulateMedia({ colorScheme: 'light' })
  await expect(page.locator('html')).not.toHaveClass(/dark/)
  await page.getByRole('link', { name: '个人中心' }).click()
  await page.getByRole('button', { name: '账户菜单' }).click()
  await page.getByRole('menuitem', { name: '退出登录' }).click()
  await expect(page.getByLabel('用户名')).toBeVisible()
  await page.goBack()
  await expect(page.getByLabel('用户名')).toBeVisible()
  await expect(page.getByText('测试用户', { exact: true })).toHaveCount(0)
})

test('刷新凭证失效后回到登录页，停止续期', async ({ page }) => {
  await stubSession(page)
  await signIn(page)
  await expect(page.getByRole('button', { name: '账户菜单' })).toBeVisible()
  let refresh = 0
  await page.route('**/api/v1/auth/refresh', (route) => {
    refresh++
    return route.fulfill({
      status: 400,
      json: { code: 400, msg: '登录已失效', data: null },
    })
  })
  await page.reload()
  await expect(page.getByLabel('用户名')).toBeVisible()
  await page.reload()
  await expect(page.getByLabel('用户名')).toBeVisible()
  expect(refresh).toBe(1)
})

test('验证码开启时显示图片，提交失败提示原因并更新验证码', async ({ page }) => {
  await stubSession(page)
  let requests = 0
  await page.route('**/api/v1/auth/captcha', (route) =>
    route.fulfill({
      json: {
        code: 200,
        msg: 'ok',
        data: { is_enabled: true, uuid: String(++requests), image: 'image' },
      },
    }),
  )
  await page.route('**/api/v1/auth/login', (route) => {
    expect(route.request().postDataJSON()).toMatchObject({
      uuid: '1',
      captcha: 'abcd',
    })
    return route.fulfill({
      status: 400,
      json: { code: 400, msg: '验证码错误', data: null },
    })
  })
  await page.goto('/login')
  await page.getByLabel('用户名').fill('sample')
  await page.getByLabel('密码', { exact: true }).fill('example')
  await page.getByLabel('验证码', { exact: true }).fill('abcd')
  await page.getByRole('button', { name: '登录', exact: true }).click()
  await expect(page.getByRole('alert')).toContainText('验证码错误')
  await expect(page.getByLabel('验证码', { exact: true })).toHaveValue('')
  expect(requests).toBe(2)
})

test('侧栏与主题跨登录保留，页签只属于当前会话', async ({ page }) => {
  await stubSession(page)
  await signIn(page, '/profile')
  await page.getByRole('button', { name: '收起侧栏' }).click()
  expect(
    (await page.context().cookies()).map(({ name }) => name),
  ).not.toContain('sidebar_state')
  await page.getByRole('button', { name: '切换主题' }).click()
  await page.getByRole('menuitemradio', { name: '深色' }).click()
  await page.reload()
  await expect(page.getByRole('button', { name: '展开侧栏' })).toBeVisible()
  await expect(page.getByRole('button', { name: '关闭个人中心' })).toBeVisible()
  await page.getByRole('button', { name: '账户菜单' }).click()
  await page.getByRole('menuitem', { name: '退出登录' }).click()
  await expect(page.getByLabel('用户名')).toBeVisible()
  expect(
    await page.evaluate(
      () =>
        JSON.parse(localStorage.getItem('fba-admin.preferences') ?? 'null')
          .state,
    ),
  ).toEqual({ theme: 'dark', sidebarCollapsed: true })
  await signIn(page)
  await expect(
    page.getByRole('heading', { name: '你好，测试用户' }),
  ).toBeVisible()
  await expect(page.getByRole('button', { name: '展开侧栏' })).toBeVisible()
  await expect(page.locator('html')).toHaveClass(/dark/)
  await expect(page.getByRole('button', { name: '关闭个人中心' })).toHaveCount(
    0,
  )
})

test('OAuth 回调只接受本标签发起的登录，并清除地址中的凭证', async ({
  page,
}) => {
  const calls = await stubSession(page)
  await page.goto('/oauth2/callback?access_token=test-login')
  await expect(page.getByLabel('用户名')).toBeVisible()
  await expect(page).toHaveURL('/login')
  expect(calls).not.toContain('/sys/users/me')
  await page.route('**/api/v1/oauth2/github', (route) =>
    route.fulfill({
      json: {
        code: 200,
        msg: 'ok',
        data: 'https://example.org/login?client_id=test',
      },
    }),
  )
  await page.route('https://example.org/**', (route) =>
    route.fulfill({ contentType: 'text/html', body: '<title>OAuth</title>' }),
  )
  await page.getByRole('button', { name: 'GitHub' }).click()
  await expect(page).toHaveURL('https://example.org/login?client_id=test')
  await page.goto('/oauth2/callback?access_token=test-login')
  await expect(page).toHaveURL('/workspace')
  expect(
    await page.evaluate(() => sessionStorage.getItem('fba-admin.oauth')),
  ).toBeNull()
  expect(calls).not.toContain('/auth/refresh')
})

test('登录恢复列表查询，退出后所有标签都不向下一账户传递原筛选', async ({
  page,
  context,
}) => {
  const other = await context.newPage()
  const menus = [
    workspace,
    {
      id: 3,
      type: 1,
      path: '/system/user',
      component: '/system/user/index',
      meta: { title: '用户管理' },
    },
  ]
  const searches: Record<string, string>[] = []
  for (const tab of [page, other]) {
    await stubSession(tab, menus)
    await tab.route('**/api/v1/sys/users?*', (route) => {
      searches.push(
        Object.fromEntries(new URL(route.request().url()).searchParams),
      )
      return route.fulfill({
        json: {
          code: 200,
          msg: 'ok',
          data: { items: [], total: 42, total_pages: 2 },
        },
      })
    })
    await tab.route('**/api/v1/sys/depts', (route) =>
      route.fulfill({ json: { code: 200, msg: 'ok', data: [] } }),
    )
  }
  await signIn(page, '/system/user?page=2&size=25&username=0007&status=0')
  await expect(page.getByLabel('跳转页码')).toHaveValue('2')
  await expect(page.getByRole('searchbox', { name: '用户名' })).toHaveValue(
    '0007',
  )
  expect(searches).toEqual([
    { page: '2', size: '25', username: '0007', status: '0' },
  ])
  await other.goto('/system/user?username=0012')
  await expect(other.getByLabel('跳转页码')).toBeVisible()
  expect(searches[1].username).toBe('0012')
  await page.getByRole('button', { name: '账户菜单' }).click()
  await page.getByRole('menuitem', { name: '退出登录' }).click()
  await expect(page).toHaveURL('/login')
  await expect(other).toHaveURL('/login')
  await expect(page.getByLabel('用户名')).toBeVisible()
  await page.getByLabel('用户名').fill('next')
  await page.getByLabel('密码', { exact: true }).fill('demo-password')
  await page.getByRole('button', { name: '登录', exact: true }).click()
  await expect(page).toHaveURL('/workspace')
  await expect(other).toHaveURL('/workspace')
  await expect(other.getByRole('button', { name: '账户菜单' })).toBeVisible()
  expect(searches).toHaveLength(2)
})

for (const id of ['7', '9012345678901234567', '9']) {
  test(`内嵌页登录回跳仅使用已授权的菜单地址：${id}`, async ({ page }) => {
    const src = 'https://example.org/reference'
    await stubSession(page, [
      workspace,
      ...[7, '9012345678901234567'].map((id) => ({
        id,
        type: 3,
        meta: { title: `文档${id}`, iframeSrc: src },
      })),
    ])
    await page.route(src, (route) =>
      route.fulfill({ body: '文档', contentType: 'text/html; charset=utf-8' }),
    )
    await signIn(page, id === '7' ? '/login?frame=7' : `/embed/${id}`)
    await expect(page).toHaveURL(`/embed/${id}`)
    if (id === '9') {
      await expect(page.getByRole('heading')).toHaveText('没有访问权限')
      await expect(page.locator('iframe')).toHaveCount(0)
    } else {
      await expect(page.locator('iframe')).toHaveAttribute('src', src)
    }
  })
}

test('切换视口时只存在一个侧栏，移动抽屉关闭不改变桌面折叠偏好', async ({
  page,
}) => {
  await stubSession(page)
  await signIn(page)
  await page.getByRole('button', { name: '收起侧栏' }).click()
  await page.setViewportSize({ width: 390, height: 844 })
  await page.getByRole('button', { name: '打开导航' }).click()
  await expect(page.locator('nav[aria-label="主导航"]')).toHaveCount(1)
  await page.setViewportSize({ width: 1280, height: 800 })
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await expect(page.getByRole('button', { name: '展开侧栏' })).toBeVisible()
  await page.setViewportSize({ width: 390, height: 844 })
  await page.getByRole('button', { name: '打开导航' }).click()
  await page.getByRole('dialog').getByRole('link', { name: '工作台' }).click()
  await expect(page.getByRole('dialog')).toHaveCount(0)
})

for (const url of ['/', '/workspace']) {
  test(`从 ${url} 恢复会话直达落点，页面代码加载期间保持等待界面`, async ({
    page,
  }) => {
    const calls = await stubSession(page)
    const paths: string[] = []
    page.on('framenavigated', (frame) => {
      if (frame === page.mainFrame()) paths.push(new URL(frame.url()).pathname)
    })
    await page.addInitScript(() =>
      localStorage.setItem('fba-admin.session', 'returning'),
    )
    let release!: () => void
    const pending = new Promise<void>((resolve) => {
      release = resolve
    })
    const chunk = '**/assets/_admin.workspace-*.js'
    await page.route(chunk, async (route) => {
      await pending
      await route.continue()
    })
    try {
      await Promise.all([
        page.waitForRequest(chunk),
        page.goto(url, { waitUntil: 'commit' }),
      ])
      await expect(page).toHaveURL('/workspace')
      await expect(page.getByLabel('正在加载页面')).toBeVisible()
      expect(paths).not.toContain('/login')
    } finally {
      release()
    }
    await expect(
      page.getByRole('heading', { name: '你好，测试用户' }),
    ).toBeVisible()
    expect(calls.filter((path) => path === '/auth/refresh')).toHaveLength(1)
  })
}

test('未授权的列表直达及登录回跳都不读取业务数据', async ({ page }) => {
  const calls = await stubSession(page, [workspace])
  await signIn(page, '/system/user')
  await expect(
    page.getByRole('heading', { name: '没有访问权限' }),
  ).toBeVisible()
  await page.goto('/system/role')
  await expect(
    page.getByRole('heading', { name: '没有访问权限' }),
  ).toBeVisible()
  expect(calls).not.toContain('/sys/users')
  expect(calls).not.toContain('/sys/roles')
})
