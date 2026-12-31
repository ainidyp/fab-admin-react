import { useMutation, useQuery } from '@tanstack/react-query'
import { Eye, EyeOff, LogIn, RefreshCw } from 'lucide-react'
import { type FormEvent, useState } from 'react'
import { providers } from '@/api/auth/oauth'
import { captchaOptions, login } from '@/api/auth/session'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Field, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from '@/components/ui/input-group'
import { Separator } from '@/components/ui/separator'
import { Spinner } from '@/components/ui/spinner'
import { ApiError } from '@/lib/http/client'
import { authorize } from '@/navigation/oauth'

export function LoginForm() {
  const captcha = useQuery(captchaOptions)
  const [visible, setVisible] = useState(false)
  const signIn = useMutation({
    mutationFn: login,
    onError: (_error, input) => {
      if (input.uuid) void captcha.refetch()
    },
  })
  const { isPending: pending, error } = signIn

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const challenge = captcha.data
    if (pending || !challenge || captcha.isFetching) return
    const data = new FormData(event.currentTarget)
    signIn.mutate({
      username: String(data.get('username')).trim(),
      password: String(data.get('password')),
      ...(challenge.is_enabled && {
        captcha: String(data.get('captcha')).trim(),
        uuid: challenge.uuid,
      }),
    })
  }
  return (
    <Card className="w-full">
      <CardHeader>
        <CardTitle>
          <h1>登录</h1>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <form className="space-y-4" onSubmit={submit}>
          <Field>
            <FieldLabel htmlFor="username">用户名</FieldLabel>
            <Input
              id="username"
              autoComplete="username"
              name="username"
              placeholder="请输入用户名"
              required
            />
          </Field>
          <Field>
            <FieldLabel htmlFor="password">密码</FieldLabel>
            <InputGroup>
              <InputGroupInput
                id="password"
                type={visible ? 'text' : 'password'}
                autoComplete="current-password"
                name="password"
                placeholder="请输入密码"
                required
              />
              <InputGroupAddon align="inline-end">
                <InputGroupButton
                  size="icon-xs"
                  aria-label={visible ? '隐藏密码' : '显示密码'}
                  onClick={() => setVisible(!visible)}
                >
                  {visible ? <EyeOff /> : <Eye />}
                </InputGroupButton>
              </InputGroupAddon>
            </InputGroup>
          </Field>
          {captcha.data?.is_enabled && (
            <Field>
              <FieldLabel htmlFor="captcha">验证码</FieldLabel>
              <div className="flex items-center gap-3">
                <Input
                  key={captcha.data.uuid}
                  id="captcha"
                  name="captcha"
                  autoComplete="off"
                  required
                  placeholder="请输入验证码"
                  className="min-w-0 flex-1"
                />
                <button
                  type="button"
                  aria-label="换一张验证码"
                  disabled={pending || captcha.isFetching}
                  onClick={() => void captcha.refetch()}
                >
                  <img
                    className="h-9 max-w-36 rounded-md"
                    alt="登录验证码"
                    src={`data:image/jpeg;base64,${captcha.data.image}`}
                  />
                </button>
              </div>
            </Field>
          )}
          {captcha.isError || captcha.fetchStatus === 'paused' ? (
            <Alert variant="destructive">
              <AlertDescription className="flex items-center justify-between">
                无法连接登录服务
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={captcha.isFetching}
                  onClick={() => void captcha.refetch()}
                >
                  <RefreshCw />
                  重试
                </Button>
              </AlertDescription>
            </Alert>
          ) : (
            error && (
              <p role="alert" className="text-destructive">
                {error instanceof ApiError
                  ? error.message
                  : '登录失败，请稍后重试'}
              </p>
            )
          )}
          <Button
            type="submit"
            disabled={pending || !captcha.isSuccess || captcha.isFetching}
            className="mt-1 w-full"
          >
            {pending ? <Spinner /> : <LogIn />}
            {pending ? '正在登录' : '登录'}
          </Button>
        </form>
      </CardContent>
      <Separator />
      <CardFooter className="grid grid-cols-2 gap-2">
        {providers.map((source) => (
          <Button
            type="button"
            variant="outline"
            key={source}
            disabled={pending}
            onClick={() => void authorize(source)}
          >
            {source === 'Github' ? 'GitHub' : source}
          </Button>
        ))}
      </CardFooter>
    </Card>
  )
}
