import { expect, test } from '@playwright/test'

test('偏好跨标签同步并保留系统模式', async ({ page, context }) => {
  await page.goto('/favicon.svg')
  await page.evaluate(() => {
    localStorage.setItem(
      'fba-admin.preferences',
      JSON.stringify({
        state: { theme: 'dark', sidebarCollapsed: true },
        version: 0,
      }),
    )
  })
  await page.route('**/api/v1/**', (route) => route.abort())
  await page.goto('/login')
  await expect(page.locator('html')).toHaveClass(/dark/)
  const prefs = await page.evaluate(() => ({
    preferences: JSON.parse(
      localStorage.getItem('fba-admin.preferences') ?? 'null',
    ),
  }))
  expect(prefs.preferences.state).toEqual({
    theme: 'dark',
    sidebarCollapsed: true,
  })

  const other = await context.newPage()
  await other.goto('/missing')
  await expect(other.locator('html')).toHaveClass(/dark/)
  await page.getByRole('button', { name: '切换主题' }).click()
  await page.getByRole('menuitemradio', { name: '浅色' }).click()
  await expect(other.locator('html')).not.toHaveClass(/dark/)
  await page.getByRole('button', { name: '切换主题' }).click()
  await page.getByRole('menuitemradio', { name: '跟随系统' }).click()
  await other.emulateMedia({ colorScheme: 'dark' })
  await expect(other.locator('html')).toHaveClass(/dark/)
  await page.reload()
  await page.getByRole('button', { name: '切换主题' }).click()
  await expect(
    page.getByRole('menuitemradio', { name: '跟随系统' }),
  ).toHaveAttribute('aria-checked', 'true')
})

test('应用脚本执行前已应用首屏主题', async ({ page }) => {
  // 暂停所有模块脚本，单独观察 HTML 与样式表提供的第一帧。
  await page.route('**/*', (route) =>
    route.request().resourceType() === 'script'
      ? route.abort()
      : route.continue(),
  )
  await page.emulateMedia({ colorScheme: 'dark' })
  await page.goto('/login')
  const html = page.locator('html')
  await expect(html).not.toHaveClass(/dark/)
  const light = await page.evaluate<string>(
    'getComputedStyle(document.documentElement).backgroundColor',
  )
  for (const theme of ['dark', 'system', 'light']) {
    await page.evaluate((theme) => {
      localStorage.setItem(
        'fba-admin.preferences',
        JSON.stringify({ state: { theme }, version: 0 }),
      )
    }, theme)
    await page.reload()
    if (theme === 'light') await expect(html).not.toHaveClass(/dark/)
    else await expect(html).toHaveClass(/dark/)
    const color = await page.evaluate<string>(
      'getComputedStyle(document.documentElement).backgroundColor',
    )
    expect(color === light).toBe(theme === 'light')
  }
})
