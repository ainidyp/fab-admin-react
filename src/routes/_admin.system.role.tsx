import { createFileRoute } from '@tanstack/react-router'
import { roleListOptions, roleListParams, roleSearch } from '@/api/system/role'
import { ListPending } from '@/components/layout/page-pending'
import { Roles } from '@/features/system/role/page.role'
import { queryClient } from '@/lib/query-client'

export const Route = createFileRoute('/_admin/system/role')({
  validateSearch: roleSearch,
  loaderDeps: ({ search }) => roleListParams(search),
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
      const options = roleListOptions(deps)
      if (!queryClient.getQueryData(options.queryKey))
        return queryClient.prefetchQuery(options)
    },
  },
  pendingComponent: ListPending,
  pendingMinMs: 0,
  component: Roles,
})
