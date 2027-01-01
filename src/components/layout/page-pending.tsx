import type { ReactNode } from 'react'
import { appTitle } from '@/config/config.env'

export function PagePending({
  children,
  label = '正在加载页面',
}: {
  children?: ReactNode
  label?: string
}) {
  return (
    <main className="page-pending" role="status" aria-label={label}>
      <title>{appTitle}</title>
      {children}
    </main>
  )
}

export function ListPending() {
  return (
    <div
      className="h-48 animate-pulse rounded-md bg-accent"
      role="status"
      aria-label="正在加载列表"
    />
  )
}
