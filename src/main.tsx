import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'

import { AppProviders, AppRouter } from '@/app/providers'
import '@fontsource-variable/geist'
import '@fontsource-variable/geist-mono'

const root = document.getElementById('root')
if (!root) throw new Error('缺少应用根节点')

createRoot(root).render(
  <StrictMode>
    <AppProviders>
      <AppRouter />
    </AppProviders>
  </StrictMode>,
)
