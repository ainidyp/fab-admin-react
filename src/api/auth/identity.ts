import { queryOptions } from '@tanstack/react-query'
import { z } from 'zod/mini'
import { authenticated } from '@/lib/auth/request'
import { idSchema } from '@/lib/http/schema'

const account = z.object({
  id: idSchema,
  is_staff: z.boolean(),
  username: z.string(),
  nickname: z.string(),
  avatar: z.nullish(z.string()),
  dept: z.nullish(z.string()),
  roles: z.array(z.string()),
  is_superuser: z.boolean(),
  email: z.nullish(z.string()),
  phone: z.nullish(z.string()),
  join_time: z.string(),
  last_login_time: z.nullish(z.string()),
})

export type Account = z.infer<typeof account>

export const identityKey = ['identity'] as const
export const accountKey = [...identityKey, 'account'] as const
export const accessKey = [...identityKey, 'access'] as const

export const accountOptions = (marker: string | null) =>
  queryOptions({
    queryKey: [...accountKey, marker],
    queryFn: async ({ signal }) =>
      account.parse(await authenticated('/sys/users/me', { signal })),
  })

export const codeOptions = (marker: string | null) =>
  queryOptions({
    queryKey: [...accessKey, 'codes', marker],
    queryFn: async ({ signal }) =>
      z.array(z.string()).parse(await authenticated('/auth/codes', { signal })),
  })

export const sidebarOptions = (marker: string | null) =>
  queryOptions({
    queryKey: [...accessKey, 'sidebar', marker],
    queryFn: ({ signal }) => authenticated('/sys/menus/sidebar', { signal }),
  })
