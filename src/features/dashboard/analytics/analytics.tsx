import { useQuery } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { ClipboardList, ListChecks, Shield, Users } from 'lucide-react'
import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from 'recharts'
import { loginsTotal } from '@/api/logs/login'
import { recentOperations } from '@/api/logs/operation'
import { schedulesTotal } from '@/api/scheduler/manage'
import { rolesTotal } from '@/api/system/role'
import { usersTotal } from '@/api/system/user'
import { TextCell } from '@/components/data-table/text-cell'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from '@/components/ui/chart'
import { Empty } from '@/components/ui/empty'
import { Spinner } from '@/components/ui/spinner'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { useSession } from '@/hooks/use-session'
import { responseErrorMessage } from '@/lib/http/schema'
import { displayTime } from '@/utils/date-time'

const metrics = [
  {
    to: '/system/user',
    query: usersTotal,
    title: '用户',
    icon: Users,
  },
  {
    to: '/system/role',
    query: rolesTotal,
    title: '角色',
    icon: Shield,
  },
  {
    to: '/scheduler/manage',
    query: schedulesTotal,
    title: '定时任务',
    icon: ListChecks,
  },
  {
    to: '/log/login',
    query: loginsTotal,
    title: '登录记录',
    icon: ClipboardList,
  },
] as const

function Total({ metric }: { metric: (typeof metrics)[number] }) {
  const query = useQuery(metric.query)
  const Icon = metric.icon
  return (
    <Link to={metric.to}>
      <Card className="h-full gap-2 transition-colors hover:bg-muted/60">
        <CardHeader>
          <CardTitle className="flex items-center justify-between text-sm font-medium text-muted-foreground max-sm:mb-2">
            {metric.title}
            <Icon />
          </CardTitle>
        </CardHeader>
        <CardContent>
          <strong className="text-2xl font-semibold tabular-nums">
            {query.data?.toLocaleString('zh-CN') ??
              (query.isError ? '读取失败' : '…')}
          </strong>
        </CardContent>
      </Card>
    </Link>
  )
}
function operationTime(value: string) {
  return displayTime(value).replace(/^\d{4}-\d{2}-\d{2} /, '')
}

function RecentTime({ value }: { value: string }) {
  const full = displayTime(value)
  const [date, time] = full.split(' ')
  return (
    <TextCell value={full}>
      {time ? (
        <>
          <span className="max-sm:hidden">{date.slice(5)} </span>
          {time}
        </>
      ) : (
        full
      )}
    </TextCell>
  )
}
function Operations() {
  const query = useQuery(recentOperations)
  return (
    <section className="mt-6">
      {query.isPending ? (
        <Empty>
          <Spinner />
        </Empty>
      ) : query.error ? (
        <Empty role="alert">
          {responseErrorMessage(query.error)}
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => void query.refetch()}
          >
            重试
          </Button>
        </Empty>
      ) : !query.data.length ? (
        <Empty>暂无数据</Empty>
      ) : (
        <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
          <Card>
            <CardHeader>
              <CardTitle>最近操作耗时</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-1">
              <ChartContainer
                config={{
                  cost_time: { label: '耗时 (ms)', color: 'var(--chart-1)' },
                }}
                className="aspect-auto min-h-56 w-full"
                aria-label="最近操作耗时（毫秒）"
              >
                <BarChart
                  data={query.data.toReversed()}
                  accessibilityLayer
                  margin={{ top: 12, right: 8, left: 0, bottom: 0 }}
                >
                  <CartesianGrid vertical={false} />
                  <XAxis
                    dataKey="opera_time"
                    tickFormatter={operationTime}
                    tickLine={false}
                    axisLine={false}
                    interval="preserveStartEnd"
                    minTickGap={64}
                  />
                  <YAxis
                    tickLine={false}
                    axisLine={false}
                    width="auto"
                    unit=" ms"
                  />
                  <ChartTooltip
                    content={
                      <ChartTooltipContent
                        formatter={(value, name) => `${name}: ${value} ms`}
                        labelFormatter={(label, payload) =>
                          `${label} · ${payload[0]?.payload.title ?? '—'}`
                        }
                      />
                    }
                  />
                  <Bar
                    dataKey="cost_time"
                    name="耗时"
                    unit=" ms"
                    fill="var(--color-cost_time)"
                    radius={[4, 4, 0, 0]}
                    maxBarSize={44}
                    isAnimationActive={false}
                  />
                </BarChart>
              </ChartContainer>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                最近操作
                <Link
                  className="text-sm font-medium text-muted-foreground hover:text-foreground"
                  to="/log/opera"
                >
                  查看全部
                </Link>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <Table className="table-fixed">
                <TableHeader>
                  <TableRow>
                    <TableHead>操作</TableHead>
                    <TableHead className="w-20 sm:w-36">时间</TableHead>
                    <TableHead className="w-16 text-right">结果</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {query.data.map((r) => (
                    <TableRow key={r.id}>
                      <TableCell className="py-2">
                        <TextCell
                          value={r.title || '—'}
                          description={`操作人：${r.username || '—'}`}
                        />
                      </TableCell>
                      <TableCell className="py-2 tabular-nums">
                        <RecentTime value={r.opera_time} />
                      </TableCell>
                      <TableCell className="text-right">
                        <Badge
                          variant="outline"
                          className={
                            r.status ? 'status-positive' : 'status-negative'
                          }
                        >
                          {r.status ? '成功' : '失败'}
                        </Badge>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </div>
      )}
    </section>
  )
}
export function Analytics() {
  const { data } = useSession()
  const visible = (path: string) =>
    data?.nav.visible.some((page) => page.path === path)
  const cards = metrics.filter((m) => visible(m.to))
  return (
    <>
      <h1 className="mb-5 page-title">数据概览</h1>
      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        {cards.map((m) => (
          <Total key={m.to} metric={m} />
        ))}
      </div>
      {visible('/log/opera') ? (
        <Operations />
      ) : (
        !cards.length && <Empty>暂无可查看的数据</Empty>
      )}
    </>
  )
}
