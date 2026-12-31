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
