import { createFileRoute } from '@tanstack/react-router'
import { userListOptions, userListParams, userSearch } from '@/api/system/user'
import { ListPending } from '@/components/layout/page-pending'
import { Users } from '@/features/system/user/page.user'
import { queryClient } from '@/lib/query-client'

export const Route = createFileRoute('/_admin/system/user')({
  validateSearch: userSearch,
  loaderDeps: ({ search }) => userListParams(search),
  preloadStaleTime: 0,
  loader: {
    staleReloadMode: 'blocking',
    handler: ({ context, cause, preload, location, deps }) => {
      if (
        preload ||
        cause !== 'enter' ||
        !context.canPrefetch?.(location.pathname)
      )
        return
      const options = userListOptions(deps)
      if (!queryClient.getQueryData(options.queryKey))
        return queryClient.prefetchQuery(options)
    },
  },
  pendingComponent: ListPending,
  pendingMinMs: 0,
  component: Users,
})
