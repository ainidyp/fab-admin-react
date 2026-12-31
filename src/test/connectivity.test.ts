import { createMemoryHistory, createRouter } from '@tanstack/react-router'
import { expect, test } from 'vitest'

import { routeTree } from '@/routeTree.gen'

test('文件路由可以加载首页', async () => {
  const router = createRouter({
    routeTree,
    history: createMemoryHistory({ initialEntries: ['/'] }),
  })

  await router.load()

  const home = router.state.matches.at(-1)
  expect(home?.routeId).toBe('/')
  expect(home?.status).toBe('success')
})
