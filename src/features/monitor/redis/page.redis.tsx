import { useQuery } from '@tanstack/react-query'
import { RefreshCw } from 'lucide-react'
import { Bar, BarChart, CartesianGrid, LabelList, XAxis, YAxis } from 'recharts'
import { getRedisReport, type RedisReport } from '@/api/monitor/redis'
import { QueryError } from '@/components/query-error'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from '@/components/ui/chart'
import { Empty } from '@/components/ui/empty'
import { Skeleton } from '@/components/ui/skeleton'
import { formatDuration } from '@/utils/duration'

const modes: Record<string, string> = {
  standalone: '单机',
  sentinel: '哨兵',
  cluster: '集群',
}
const roles: Record<string, string> = {
  master: '主节点',
  slave: '从节点',
  replica: '副本',
}
function report(data: RedisReport) {
  return {
    info: data.info,
    stats: data.stats
      .map(({ name, value }) => ({ name, calls: Number(value) }))
      .sort((a, b) => b.calls - a.calls),
  }
}
export function Redis() {
  const query = useQuery({
    queryKey: ['redis'],
    queryFn: ({ signal }) => getRedisReport(signal),
    select: report,
  })
  const stats = query.data?.stats ?? []
  return (
    <>
      <header className="mb-5 flex flex-wrap items-center justify-between gap-2">
        <h1 className="page-title">Redis 监控</h1>
        <Button
          type="button"
          variant="outline"
          disabled={query.isFetching}
          onClick={() => void query.refetch()}
        >
          <RefreshCw className={query.isFetching ? 'animate-spin' : ''} />
          刷新
        </Button>
      </header>
      {query.error && (
        <QueryError error={query.error} onRetry={query.refetch} />
      )}
      {query.isPending && (
        <div
          className="grid gap-4 lg:grid-cols-[minmax(19rem,2fr)_minmax(0,3fr)]"
          role="status"
          aria-label="正在加载"
        >
          <Skeleton className="h-72" />
          <Skeleton className="h-72" />
        </div>
      )}
      {query.data && (
        <div className="grid gap-4 lg:grid-cols-[minmax(19rem,2fr)_minmax(0,3fr)]">
          <Card>
            <CardHeader>
              <CardTitle>实例信息</CardTitle>
            </CardHeader>
            <CardContent>
              <dl className="detail-list">
                <dt>版本</dt>
                <dd>{query.data.info.redis_version}</dd>
                <dt>运行模式</dt>
                <dd>
                  {modes[query.data.info.redis_mode] ??
                    query.data.info.redis_mode}
                </dd>
                <dt>角色</dt>
                <dd>{roles[query.data.info.role] ?? query.data.info.role}</dd>
                <dt>端口</dt>
                <dd>{query.data.info.tcp_port}</dd>
                <dt>运行时长</dt>
                <dd>{formatDuration(query.data.info.uptime)}</dd>
                <dt>连接数</dt>
                <dd>{query.data.info.connected_clients}</dd>
                <dt>键数量</dt>
                <dd>{query.data.info.keys_num}</dd>
                <dt>已用内存</dt>
                <dd>{query.data.info.used_memory_human}</dd>
                <dt>每秒操作数</dt>
                <dd>{query.data.info.instantaneous_ops_per_sec}</dd>
                <dt>命令总数</dt>
                <dd>{query.data.info.total_commands_processed}</dd>
                <dt>拒绝连接</dt>
                <dd>{query.data.info.rejected_connections}</dd>
              </dl>
            </CardContent>
          </Card>
          <Card className="min-w-0 max-lg:order-first">
            <CardHeader>
              <CardTitle>命令调用</CardTitle>
            </CardHeader>
            <CardContent>
              {!stats.length ? (
                <Empty>暂无命令数据</Empty>
              ) : (
                <div className="max-h-[min(32rem,55svh)] overflow-auto">
                  <ChartContainer
                    config={{
                      calls: { label: '调用次数', color: 'var(--chart-1)' },
                    }}
                    aria-label="Redis 命令调用次数"
                    className="aspect-auto w-full min-w-0"
                    style={{ height: Math.max(128, stats.length * 36 + 16) }}
                  >
                    <BarChart
                      data={stats}
                      layout="vertical"
                      margin={{ right: 68, top: 6, bottom: 6, left: 0 }}
                      accessibilityLayer
                    >
                      <CartesianGrid horizontal={false} />
                      <XAxis type="number" hide allowDecimals={false} />
                      <YAxis
                        type="category"
                        dataKey="name"
                        tickLine={false}
                        axisLine={false}
                        interval={0}
                        width="auto"
                      />
                      <ChartTooltip
                        content={
                          <ChartTooltipContent
                            formatter={(value, name) =>
                              `${name}: ${Number(value).toLocaleString('zh-CN')}`
                            }
                          />
                        }
                      />
                      <Bar
                        fill="var(--color-calls)"
                        dataKey="calls"
                        name="调用次数"
                        radius={[0, 4, 4, 0]}
                        maxBarSize={18}
                        isAnimationActive={false}
                      >
                        <LabelList
                          dataKey="calls"
                          position="right"
                          fill="var(--foreground)"
                          formatter={(value) =>
                            Number(value).toLocaleString('zh-CN')
                          }
                        />
                      </Bar>
                    </BarChart>
                  </ChartContainer>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      )}
    </>
  )
}
