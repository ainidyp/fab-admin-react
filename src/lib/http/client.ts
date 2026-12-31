import axios, { type AxiosRequestConfig } from 'axios'
import { z } from 'zod/mini'

const client = axios.create({
  baseURL: '/api/v1',
  timeout: 15000,
  // 保留 FBA 大整数主键的原始十进制表示。
  parseReviver: (_key, value: unknown, context) =>
    typeof value === 'number' &&
    Number.isInteger(value) &&
    !Number.isSafeInteger(value) &&
    context?.source
      ? context.source
      : value,
})
const envelope = z.object({
  code: z.number(),
  msg: z.string(),
  data: z.unknown(),
})

export class ApiError extends Error {
  readonly status: number
  constructor(message: string, status: number) {
    super(message)
    this.status = status
  }
}

export type RequestOptions = {
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE'
  params?: Record<string, string | number | undefined>
  result?: 'blob' | 'message'
  token?: string
  data?: unknown
  signal?: AbortSignal
  parseReviver?: AxiosRequestConfig['parseReviver']
}

export async function request(
  path: string,
  {
    method = 'GET',
    token,
    data,
    params,
    result,
    signal,
    parseReviver,
  }: RequestOptions = {},
) {
  const response = await client
    .request<unknown>({
      url: path,
      method,
      data,
      params,
      ...(parseReviver && { parseReviver }),
      responseType: result === 'blob' ? 'blob' : undefined,
      signal,
      headers: {
        ...(token && { Authorization: `Bearer ${token}` }),
        ...(typeof data === 'string' && { 'Content-Type': 'application/json' }),
      },
      validateStatus: () => true,
    })
    .catch((error: unknown) => {
      if (axios.isCancel(error)) throw error
      throw new ApiError('无法连接服务，请检查网络后重试', 0)
    })
  if (
    response.data instanceof Blob &&
    response.status === 200 &&
    !response.data.type.includes('json')
  )
    return response.data
  const body = envelope.safeParse(
    response.data instanceof Blob
      ? await new Response(response.data).json().catch(() => null)
      : response.data,
  )
  if (!body.success || response.status >= 500) {
    throw new ApiError('服务暂时不可用，请稍后重试', response.status)
  }
  if (response.status >= 400 || body.data.code !== 200) {
    throw new ApiError(
      body.data.msg,
      response.status >= 400 ? response.status : body.data.code,
    )
  }
  if (result === 'blob') throw new ApiError('下载失败', response.status)
  return result === 'message' ? body.data.msg : body.data.data
}
