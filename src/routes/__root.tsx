import {
  createRootRoute,
  Link,
  Outlet,
  useRouter,
} from '@tanstack/react-router'

export const Route = createRootRoute({
  component: Outlet,
  notFoundComponent: function NotFound() {
    return (
      <main className="grid min-h-svh place-content-center gap-4 p-6 text-center">
        <h1 className="text-2xl font-semibold">页面不存在</h1>
        <Link className="underline underline-offset-4" to="/">
          返回首页
        </Link>
      </main>
    )
  },
  errorComponent: function RouteError() {
    const router = useRouter()

    return (
      <main className="grid min-h-svh place-content-center gap-4 p-6 text-center">
        <h1 className="text-2xl font-semibold">页面加载失败</h1>
        <button
          className="underline underline-offset-4"
          onClick={() => void router.invalidate()}
          type="button"
        >
          重新加载
        </button>
      </main>
    )
  },
})
