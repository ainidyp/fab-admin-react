import {
  isCancelledError,
  MutationCache,
  QueryClient,
} from '@tanstack/react-query'
import { isCancel } from 'axios'
import { toast } from 'sonner'

export const queryClient = new QueryClient({
  mutationCache: new MutationCache({
    onError(error, _variables, _context, mutation) {
      if (
        mutation.meta?.notifyError &&
        error.name !== 'AbortError' &&
        !isCancel(error) &&
        !isCancelledError(error)
      )
        toast.error(error.message)
    },
  }),
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      retry: false,
      refetchOnWindowFocus: false,
    },
    mutations: { retry: false, gcTime: 0, networkMode: 'always' },
  },
})
