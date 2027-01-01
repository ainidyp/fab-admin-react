---
name: develop-framework
description: 在 FBA Admin React 扩展或维护应用运行机制，包括应用装配、全局订阅、HTTP 与会话、查询策略、路由导航和偏好同步。
---

# 基础框架开发

从调用方要获得的能力确定改动位置。优先扩展已有技术机制。页内操作顺序和业务条件由使用方维护，框架负责稳定的调用约定、共享资源与生命周期。

## 实现入口

以下目录相对 `src/`。

| 能力       | 接入方式                                                                                          |
| ---------- | ------------------------------------------------------------------------------------------------- |
| 应用初始化 | `main.tsx` 创建 React 根，`app/providers.tsx` 组合上下文，`app/router.ts` 创建路由                |
| 网络与身份 | `lib/http` 处理传输与响应，`lib/auth` 处理凭证，`app` 负责会话数据与其他资源的协作                |
| 查询行为   | `lib/query-client.ts` 提供 QueryClient，具体查询可在接口领域用 `queryOptions` 表达自己的策略      |
| 路由导航   | `routes` 声明入口，`navigation` 解释菜单和目标地址，`components/layout` 消费导航结果              |
| 客户端状态 | `hooks` 提供 React 消费接口，`stores` 管理独立共享状态，`app/appearance.tsx` 将外观偏好应用到页面 |
| 环境与构建 | `config` 读取客户端配置，Vite 配置控制开发代理与构建。客户端可见的配置不承载秘密                  |

## 装配与资源管理

```mermaid
flowchart TD
    A[React StrictMode] --> B[QueryClientProvider]
    B --> C[Appearance]
    C --> D[SessionProvider]
    D --> E[RouterProvider]
    E --> F[布局与当前页面]
```

依赖上下文的消费者放在对应 Provider 内部。跨页面持有的资源由稳定的上层装配，随页面离开的资源在页面卸载时释放。订阅、事件、定时器和连接的清理应与建立成对，能够承受 StrictMode 下的重新挂载。

### 把已有外部状态接入 React

假设界面需要显示 TanStack Query 使用的联网判断。`onlineManager` 已维护快照与事件订阅，通过 `useSyncExternalStore` 接入即可，无需再给 `window` 添加一套监听或复制到 store。

`src/hooks/use-query-online.ts`

```ts
import { onlineManager } from '@tanstack/react-query'
import { useSyncExternalStore } from 'react'

function subscribe(notify: () => void) {
  return onlineManager.subscribe(notify)
}

function getSnapshot() {
  return onlineManager.isOnline()
}

export function useQueryOnline() {
  return useSyncExternalStore(subscribe, getSnapshot)
}
```

调用方只关心当前快照。需要提示的区域挂载下列组件即可。

```tsx
import { useQueryOnline } from '@/hooks/use-query-online'

export function ConnectionHint() {
  const online = useQueryOnline()
  return online ? null : <p role="status">当前处于离线状态</p>
}
```

React 在订阅结束时调用 `subscribe` 返回的解除函数。Query 默认先假定在线，再响应浏览器的联网与离线事件。该值不能证明后端服务可用，也不能说明某项请求已暂停。判断具体查询是否暂停时使用它的 `fetchStatus`。只为界面显示状态时，不要替换全局监听策略。

## 修改运行机制

**请求与续期**　公开请求通过 `request` 处理 HTTP 状态、响应外层与错误。`authenticated` 为受保护调用提供凭证。登录建立新会话标记，访问令牌只保存在内存。读取可以触发恢复，同一会话的并发续期共享结果，变更 Cookie 的操作沿用 `withCookie`。读取在续期后至多重试一次，已发出的写入不自动重放。

**身份变化**　账号、权限码和侧栏通过会话上下文组合。`accountKey` 覆盖账号，`accessKey` 覆盖权限码和菜单，`identityKey` 覆盖两组查询。按实际变化选择失效范围。切换会话标记时清理旧缓存，普通续期不更换标记。依赖令牌的连接还要响应令牌变化。应用装配层可用 `@/lib/auth/session` 的 `session.subscribe` 观察 `marker`、`token` 和 `id`，初始化时读取 `session.getState()`，清理时取消订阅并关闭连接。异步初始化完成后核对本次绑定仍有效且凭证仍属当前会话，及时释放迟到的资源。

**导航与回跳**　受保护的本地页面由文件路由和菜单共同接入。`readNavigation` 匹配 `path` 与 `component`，分别产生侧栏树、可见页面、访问索引和默认落点。隐藏入口的页面仍可能允许直达。调整回跳时区分匿名访问恢复目标和切换账号，保留原有地址解析对大整数标识符的处理。

**偏好与配置**　持久化偏好通过 Zustand `persist` 的 `partialize` 选择字段，跨标签页变化通过 `storage` 事件触发恢复。明确状态属于浏览器、账号还是当前工作区。新增配置时说明在哪里读取、何时重新生效，避免业务模块各自维护默认值。

## 从使用方验证

示例可通过切换离线与在线状态观察提示出现和消失，再卸载组件确认订阅解除。会话与连接变更重点验证并发、切换身份和迟到结果。公共默认策略变更还要检查使用独立配置的调用方。
