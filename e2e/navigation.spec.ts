import { expect, test } from '@playwright/test'

test('多级菜单、面包屑、页签上下文与受控内嵌入口', async ({
  page,
  baseURL,
}) => {
  const url = 'https://example.org/reference'
  const sidebar = [
    {
      id: 1,
      type: 0,
      meta: { title: '业务中心' },
      children: [
        {
          id: 2,
          type: 0,
          meta: { title: '组织管理' },
          children: [
            {
              id: 3,
              type: 1,
              path: '/workspace',
              component: '/dashboard/workspace/index',
              meta: { title: '工作台' },
            },
            {
              id: 4,
              type: 1,
              path: '/profile',
              component: '/_core/profile/index',
              meta: { title: '个人中心', hideInMenu: true },
            },
            {
              id: 5,
              type: 1,
              path: '/system/user',
              component: '/system/user/index',
              meta: { title: '停用入口', menuVisibleWithForbidden: true },
            },
          ],
        },
      ],
    },
    {
      id: 6,
      type: 0,
      meta: { title: '资源' },
      children: [
        { id: 7, type: 3, meta: { title: '接口文档', iframeSrc: url } },
        {
          id: 8,
          type: 4,
          meta: { title: '项目主页', link: 'https://example.org/' },
        },
      ],
    },
  ]
  if (!baseURL) throw new Error('测试预览地址未配置')
  await page.context().setStorageState({
    cookies: [],
    origins: [
      {
        origin: baseURL,
        localStorage: [{ name: 'fba-admin.session', value: 'demo' }],
      },
    ],
  })
  await page.route('https://example.org/**', (route) =>
    route.fulfill({
      body: '<strong>参考页面</strong>',
      contentType: 'text/html; charset=utf-8',
    }),
  )
  await page.route('**/api/v1/**', (route) => {
    const values: Record<string, unknown> = {
      '/api/v1/auth/refresh': {
        access_token: 'mock',
        session_uuid: 'test-session-id',
      },
      '/api/v1/sys/users/me': {
        id: 1,
        username: 'demo',
        nickname: '示例',
        roles: [],
        is_staff: true,
        is_superuser: false,
        join_time: '2025-01-01',
      },
      '/api/v1/sys/menus/sidebar': sidebar,
      '/api/v1/auth/codes': [],
    }
    const path = new URL(route.request().url()).pathname
    if (!(path in values)) throw new Error(`未预期的请求 ${path}`)
    return route.fulfill({ json: { code: 200, msg: 'ok', data: values[path] } })
  })
  await page.goto('/workspace?term=notice&page=2')
  const nav = page.getByRole('navigation', { name: '主导航' })
  const tabs = page.getByRole('navigation', { name: '已打开页面' })
  const business = nav.getByRole('button', { name: '业务中心' })
  const organization = nav.getByRole('button', { name: '组织管理' })
  const resources = nav.getByRole('button', { name: '资源' })
  const crumbs = page.getByRole('navigation', { name: '面包屑' })
  await expect(crumbs.getByRole('listitem')).toHaveText([
    '业务中心',
    '组织管理',
    '工作台',
  ])
  await expect(organization).toHaveAttribute('aria-expanded', 'true')
  await expect(nav.getByText('个人中心')).toHaveCount(0)
  await expect(nav.getByText('停用入口')).toHaveCount(0)
  await resources.click()
  await expect(nav.getByRole('link', { name: '项目主页' })).toHaveAttribute(
    'target',
    '_blank',
  )
  await nav.getByRole('link', { name: '接口文档' }).click()
  await expect(page).toHaveURL('/embed/7')
  await expect(page.locator('iframe')).toHaveAttribute('src', url)
  await expect(crumbs.getByRole('listitem')).toHaveText(['资源', '接口文档'])
  await expect(business).toHaveAttribute('aria-expanded', 'true')
  await expect(organization).toHaveAttribute('aria-expanded', 'true')
  await tabs.getByRole('link', { name: '工作台' }).click()
  await expect(page).toHaveURL('/workspace?term=notice&page=2')
  await expect(resources).toHaveAttribute('aria-expanded', 'true')
  await organization.click()
  await business.click()
  await tabs.getByRole('link', { name: '接口文档' }).click()
  await expect(page).toHaveURL('/embed/7')
  await expect(business).toHaveAttribute('aria-expanded', 'false')
  await page.goBack()
  await expect(nav.getByRole('link', { name: '工作台' })).toBeInViewport()
  await expect(resources).toHaveAttribute('aria-expanded', 'true')
  await page.getByRole('button', { name: '收起侧栏' }).click()
  await resources.click()
  await page
    .getByRole('dialog', { name: '资源' })
    .getByRole('link', { name: '接口文档' })
    .click()
  await expect(page).toHaveURL('/embed/7')
  await page.getByRole('button', { name: '展开侧栏' }).click()
  await expect(organization).toHaveAttribute('aria-expanded', 'true')
  await expect(resources).toHaveAttribute('aria-expanded', 'true')
  await page.setViewportSize({ width: 390, height: 844 })
  await page.getByRole('button', { name: '打开导航' }).click()
  await nav.getByRole('link', { name: '工作台' }).click()
  await expect(page.getByRole('dialog')).toBeHidden()
  await page.getByRole('button', { name: '打开导航' }).click()
  await expect(resources).toHaveAttribute('aria-expanded', 'true')
  await expect(organization).toHaveAttribute('aria-expanded', 'true')
  await page.keyboard.press('Escape')
  await page.setViewportSize({ width: 1280, height: 800 })
  await page.goto('/embed/7?url=https://untrusted.invalid')
  await expect(page.locator('iframe')).toHaveAttribute('src', url)
  await page.goto('/embed/9')
  await expect(page.getByRole('heading')).toHaveText('没有访问权限')
  await expect(page.locator('iframe')).toHaveCount(0)
})
