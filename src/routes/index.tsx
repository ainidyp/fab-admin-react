import { createFileRoute, Navigate } from '@tanstack/react-router'

export const Route = createFileRoute('/')({
  component: function Index() {
    return <Navigate to="/login" replace />
  },
})
