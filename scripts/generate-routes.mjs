import { Generator, getConfig } from '@tanstack/router-generator'

// tsc 需要在 Vite 启动前读取文件路由的类型。
const root = process.cwd()
const config = getConfig({ target: 'react', autoCodeSplitting: true }, root)
await new Generator({ config, root }).run()
