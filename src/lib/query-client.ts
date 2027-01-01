import {
  isCancelledError,
  MutationCache,
  QueryCache,
  QueryClient,
} from '@tanstack/react-query'
import { isCancel } from 'axios'
import { toast } from 'sonner'
import { ApiError } from './http/client'

export const queryClient = new QueryClient({
  queryCache: new QueryCache({
    onError(error, query) {
      // 续期等请求处理结束后仍无权读取，保留错误供重试，撤下该查询的旧结果。
      if (
        error instanceof ApiError &&
        (error.status === 401 || error.status === 403) &&
        query.state.data !== undefined
      ) {
        query.setState({ data: undefined, dataUpdatedAt: 0 })
      }
    },
  }),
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
