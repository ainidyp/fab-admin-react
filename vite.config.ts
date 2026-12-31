import { fileURLToPath } from 'node:url'

import tailwindcss from '@tailwindcss/vite'
import { tanstackRouter } from '@tanstack/router-plugin/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

const proxy = {
  '/ws/socket.io': { target: 'http://127.0.0.1:8000', ws: true },
  '/api': 'http://127.0.0.1:8000',
  '/static/upload': 'http://127.0.0.1:8000',
}

export default defineConfig(({ mode }) => ({
  server: mode === 'e2e' ? {} : { proxy },
  plugins: [
    tanstackRouter({ target: 'react', autoCodeSplitting: true }),
    react(),
    tailwindcss(),
  ],
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  build: {
    outDir: mode === 'e2e' ? '.cache/e2e/dist' : 'dist',
  },
  test: {
    environment: 'node',
    include: ['src/**/*.test.{ts,tsx}'],
  },
}))
