import { createRouter, parseSearchWith } from '@tanstack/react-router'
import { acceptToken } from '@/lib/auth/session'
import { consumeCallback } from '@/navigation/oauth'
import { routeTree } from '@/routeTree.gen'

const callback = consumeCallback()
if (callback) acceptToken(callback.token, callback.id)

export const router = createRouter({
  routeTree,
  parseSearch: parseSearchWith((raw) => {
    const value: unknown = JSON.parse(raw)
    return typeof value === 'number' &&
      Number.isInteger(value) &&
      !Number.isSafeInteger(value)
      ? raw
      : value
  }),
  trailingSlash: 'never',
  defaultPreload: 'intent',
  scrollRestoration: true,
})

declare module '@tanstack/react-router' {
  interface HistoryState {
    returnSearch?: Record<string, unknown>
  }

  interface Register {
    router: typeof router
  }
}
