# FBA Admin React

FastAPI Best Architecture 的 React 管理端，使用 TypeScript 和 Vite 开发。工程设计和协作原则见 [AGENTS.md](AGENTS.md)。

## 本地开发

在仓库根目录核对 [package.json](package.json) 中的 `engines.node` 和 `packageManager`，使用对应的 Node.js 和 pnpm 版本。

```sh
pnpm install --frozen-lockfile
pnpm dev
```

打开终端显示的地址。登录页可以独立打开，登录和业务操作需要后端服务。可在 `.env.local` 中设置 `VITE_APP_TITLE`，示例见 [.env.example](.env.example)。

### 接口联调

[Vite 配置](vite.config.ts) 中的 `backend` 指定开发代理的目标服务。切换联调环境时调整该值，确认开发服务已加载新配置。HTTP 接口、Socket.IO 和上传资源分别通过 `/api`、`/ws/socket.io` 和 `/static/upload` 转发。

在后端服务地址下访问 `/docs` 查看 Swagger UI，访问 `/openapi` 获取接口定义。第三方登录回调路径为 `/oauth2/callback`，账号绑定后返回 `/profile`。

## 项目检查

| 命令             | 用途                                     |
| ---------------- | ---------------------------------------- |
| `pnpm check`     | Biome 代码和格式检查                     |
| `pnpm typecheck` | 生成文件路由树并执行 TypeScript 类型检查 |
| `pnpm test`      | 运行 Vitest 单元测试                     |
| `pnpm test:e2e`  | 运行 Playwright 浏览器测试               |

首次运行浏览器测试前用 `pnpm exec playwright install chromium` 安装所需浏览器。Playwright 会自行构建并启动独立预览，使用模拟接口。测试地址和端口见 [Playwright 配置](playwright.config.ts)，运行时需保持该端口空闲。

## 构建与预览

```sh
pnpm build
pnpm preview
```

`pnpm build` 先执行类型检查，再生成生产产物。输出目录由 [Vite 配置](vite.config.ts) 中的 `build.outDir` 决定。`pnpm preview` 在本地预览已构建的产物，访问地址以终端输出为准。

采用 FBA 托管时，将生产输出目录内的文件复制到后端的 `front/` 目录，使入口位于 `front/index.html`。
