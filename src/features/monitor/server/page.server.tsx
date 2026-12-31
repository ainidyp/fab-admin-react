import { useQuery } from '@tanstack/react-query'
import { RefreshCw } from 'lucide-react'
import { getServerInfo, type Host } from '@/api/monitor/server'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Empty } from '@/components/ui/empty'
import { Progress } from '@/components/ui/progress'
import { Spinner } from '@/components/ui/spinner'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { responseErrorMessage } from '@/lib/http/schema'
import { formatDuration } from '@/utils/duration'

function Meter({ value }: { value: number }) {
  return (
    <div className="flex items-center gap-3 text-lg font-semibold tabular-nums">
      <Progress value={value} aria-label="使用率" className="min-w-0 flex-1" />
      {value}%
    </div>
  )
}
function HostInfo({ host }: { host: Host }) {
  const { cpu, mem, sys, disk, service } = host
  return (
    <div className="space-y-4">
      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>CPU</CardTitle>
          </CardHeader>
          <CardContent>
            <Meter value={cpu.usage} />
            <dl className="detail-list">
              <dt>物理核心</dt>
              <dd>{cpu.physical_num}</dd>
              <dt>逻辑核心</dt>
              <dd>{cpu.logical_num}</dd>
              <dt>当前频率</dt>
              <dd>{`${cpu.current_freq} MHz`}</dd>
            </dl>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>内存</CardTitle>
          </CardHeader>
          <CardContent>
            <Meter value={mem.usage} />
            <dl className="detail-list">
              <dt>总量</dt>
              <dd>{`${mem.total} GB`}</dd>
              <dt>已用</dt>
              <dd>{`${mem.used} GB`}</dd>
              <dt>可用</dt>
              <dd>{`${mem.free} GB`}</dd>
            </dl>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>服务器</CardTitle>
          </CardHeader>
          <CardContent>
            <dl className="detail-list">
              <dt>主机名</dt>
              <dd>{sys.name}</dd>
              <dt>IP 地址</dt>
              <dd>{sys.ip}</dd>
              <dt>系统</dt>
              <dd>{sys.os}</dd>
              <dt>架构</dt>
              <dd>{sys.arch}</dd>
            </dl>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>服务</CardTitle>
          </CardHeader>
          <CardContent>
            <dl className="detail-list">
              <dt>名称</dt>
              <dd>{service.name}</dd>
              <dt>版本</dt>
              <dd>{service.version}</dd>
              <dt>启动时间</dt>
              <dd>{service.startup}</dd>
              <dt>运行时长</dt>
              <dd>{formatDuration(service.elapsed)}</dd>
            </dl>
          </CardContent>
        </Card>
      </div>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>挂载目录</TableHead>
            <TableHead>设备</TableHead>
            <TableHead>类型</TableHead>
            <TableHead>总量</TableHead>
            <TableHead>已用</TableHead>
            <TableHead>可用</TableHead>
            <TableHead>使用率</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {disk.map((d) => (
            <TableRow key={d.dir}>
              <TableCell>{d.dir}</TableCell>
              <TableCell>{d.device}</TableCell>
              <TableCell>{d.type}</TableCell>
              <TableCell>{d.total}</TableCell>
              <TableCell>{d.used}</TableCell>
              <TableCell>{d.free}</TableCell>
              <TableCell>{d.usage}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  )
}
export function Server() {
  const query = useQuery({
    queryKey: ['server'],
    queryFn: ({ signal }) => getServerInfo(signal),
  })
  return (
    <>
      <header className="mb-5 flex flex-wrap items-center justify-between gap-2">
        <h1 className="page-title">服务监控</h1>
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
      ) : (
        <HostInfo host={query.data} />
      )}
    </>
  )
}
