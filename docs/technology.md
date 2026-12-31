# 技术规范

[工程规范首页](README.md) · [架构规范](architecture.md) · [开发规范](development.md)

先确定数据从哪里来、由谁修改、需要保留多久。**每份状态由一个机制管理，其他使用方直接读取、订阅或派生。**

## 状态归属

| 状态                                 | 管理者                  | 使用方式                                           |
| ------------------------------------ | ----------------------- | -------------------------------------------------- |
| 弹窗开关、当前编辑对象、局部展开     | React                   | 放在最接近使用方的组件，需要协作时提升到共同父组件 |
| 主题偏好、桌面侧栏折叠等客户端偏好   | Zustand                 | 按需订阅和持久化，仅保存需要跨页面保留的内容       |
| 当前地址、已提交筛选、页码、每页数量 | TanStack Router         | 路由解析查询参数，页面读取并通过导航更新           |
| 当前用户、列表、详情、下拉选项       | TanStack Query          | 查询定义统一请求和缓存标识，组件直接消费查询结果   |
| 保存、删除、执行等请求进度和结果     | TanStack Query Mutation | 使用请求自身的状态处理提交中、成功和失败           |
| 列顺序、尺寸、显隐、行选择、本页筛选 | TanStack Table          | 默认由表格实例管理，需要外部控制的部分单独接入     |
| 编辑草稿、字段联动、输入错误         | TanStack Form           | 订阅所需字段，通过表单能力提交和重置               |

以**按名称搜索**为例，提交前的输入是草稿，提交后由 Router 保存生效条件。Query 以生效条件请求列表，Table 直接展示结果。浏览器后退时按地址恢复查询，不将整份列表复制到组件状态或 Zustand。

## 技术协作

### React、Context 与 Zustand

- 能从已有数据得出的标题、计数、按钮可用状态，在渲染时计算。需要与浏览器或外部连接同步时再使用 Effect，组件卸载时解除订阅或释放连接。
- 跨层共享已有值可使用 React Context 或已有 Provider。当前身份由 Query 管理。Zustand 保存主题偏好，应用结合系统设置计算实际明暗，通过 Context 提供给组件。

参考 [React 状态结构](https://react.dev/learn/choosing-the-state-structure)。

### Router、Query 与 Table

- 使用 Router 的 `validateSearch` 解析地址参数。传给接口的参数只包含公开契约支持的字段。
- 查询键包含决定返回结果的参数。跨页面复用同一查询时，使用 `queryOptions` 一起声明查询键和请求函数。将查询提供的取消信号传到 Axios。
- 数据修改成功后，依据界面需要选择更新已有缓存或使相关查询失效。使用 Query 原生的精确匹配和前缀匹配，刷新范围见[开发规范](development.md)。
- Table 按场景组合列、排序、筛选、分页、选择或树形能力。使用接口分页时启用手动分页，从 Router 派生分页状态，向表格提供接口返回的总数或总页数。表格翻页通过导航更新地址。

参考 [Router 查询参数](https://tanstack.com/router/latest/docs/guide/search-params)、[Query 查询定义](https://tanstack.com/query/latest/docs/framework/react/guides/query-options)、[查询失效](https://tanstack.com/query/latest/docs/framework/react/guides/query-invalidation) 和 [Table v9 状态管理](https://tanstack.com/table/v9/docs/framework/react/guide/table-state)。

### Form、TypeScript 与 Zod

- 业务编辑默认使用 TanStack Form。依赖其他输入的控件直接订阅字段，字段变化引起的联动使用字段监听。只需在提交时读取原生控件的简单表单可以使用 `FormData`，文件上传按接口要求构造请求体。
- TypeScript 描述接口、表单和组件之间的数据关系。只在需要运行时约束或转换的边界使用 Zod，例如 URL 参数、用户输入的 JSON。避免逐层重复解析同一份已确认的数据。
- 字段校验用于反馈错误，提交转换用于取得接口需要的值。使用带转换的 Schema 时，明确提交回调拿到的值，避免把输入字符串直接当成已转换对象。

参考 [TanStack Form 提交处理](https://tanstack.com/form/latest/docs/framework/react/guides/submission-handling)。

## 通信与界面能力

| 技术                         | 项目用法                                                                                   |
| ---------------------------- | ------------------------------------------------------------------------------------------ |
| Axios                        | HTTP 请求、参数、请求体、取消、响应和传输异常。统一处理 FBA 响应结构，业务接口声明具体请求 |
| Socket.IO                    | 按实时接口契约建立和释放连接，连接状态跟随会话                                             |
| shadcn/ui、Radix UI、Base UI | 组合输入、选择、弹层、焦点管理和键盘操作，优先使用现有组件的公开能力                       |
| Tailwind CSS、组件变体       | 统一主题、尺寸、语义样式与响应式布局                                                       |
| Recharts、dnd-kit            | 分别负责图表和拖拽交互，业务模块提供数据和操作目标                                         |

技术选型从浏览器、React 和项目已采用的技术开始。需要扩展时查阅官方组件、示例和兼容的成熟库。版本以 [package.json](../package.json) 和[锁文件](../pnpm-lock.yaml) 为准，示例按实际安装版本使用。直接使用已满足需求的 API，避免为透传参数再造一层调用方式。
