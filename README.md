# FBA Admin React

FastAPI Best Architecture 的 React 管理端。

## 工程规范

开发与评审参阅[前端工程规范](docs/README.md)。AI 协作遵循[工作规范](AGENTS.md)。

## 本地运行

使用 Node.js `>=24.18.0 <25` 和 pnpm `11.15.1`，版本见 [package.json](package.json)。

```sh
pnpm install --frozen-lockfile
pnpm dev
```

打开终端显示的地址。登录页可独立打开。联调时，[Vite](vite.config.ts) 将 `/api`、`/ws/socket.io` 和 `/static/upload` 转发到 `http://127.0.0.1:8001`。

本地接口文档见 [Swagger UI](http://127.0.0.1:8001/docs)，接口定义见 [OpenAPI](http://127.0.0.1:8001/openapi)。

可在 `.env.local` 中设置 `VITE_APP_TITLE`，示例见 [.env.example](.env.example)。第三方登录回调路径为 `/oauth2/callback`，绑定后返回 `/profile`。

## 构建与预览

```sh
pnpm build
pnpm preview
```

构建产物位于 `dist/`。由 FBA 托管时，将其内容复制到后端的 `front/` 目录，入口为 `front/index.html`。

## 检查

```sh
pnpm check
pnpm typecheck
pnpm test
pnpm test:e2e
```

首次运行浏览器测试前执行 `pnpm exec playwright install chromium`。测试使用模拟接口，预览地址为 `http://127.0.0.1:4173`。
