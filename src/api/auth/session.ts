import { queryOptions } from '@tanstack/react-query'
import { z } from 'zod/mini'
import {
  acceptToken,
  credentials,
  forgetSession,
  session,
  sessionMarker,
  withCookie,
} from '@/lib/auth/session'
import { request } from '@/lib/http/client'
import { queryClient } from '@/lib/query-client'
import { identityKey } from './identity'

export const captchaOptions = queryOptions({
  queryKey: ['captcha'],
  queryFn: async ({ signal }) =>
    z
      .object({
        is_enabled: z.boolean(),
        uuid: z.string(),
        image: z.string(),
      })
      .parse(await request('/auth/captcha', { signal })),
  staleTime: 0,
  retry: false,
})

export async function login(input: {
  username: string
  password: string
  uuid?: string
  captcha?: string
}) {
  await withCookie(async () => {
    const data = await request('/auth/login', { method: 'POST', data: input })
    const credential = credentials.parse(data)
    acceptToken(credential.access_token, credential.session_uuid)
  })
}

export async function logout() {
  const { marker } = session.getState()
  await queryClient.cancelQueries({ queryKey: identityKey })
  await withCookie(async () => {
    if (!marker || marker !== sessionMarker()) return
    try {
      await request('/auth/logout', {
        method: 'POST',
        token: session.getState().token,
      })
    } finally {
      if (marker === sessionMarker()) forgetSession()
    }
  })
}
