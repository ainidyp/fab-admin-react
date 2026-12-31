import { createFileRoute } from '@tanstack/react-router'
import { menuSearch } from '@/api/system/menu'
import { Menus } from '@/features/system/menu/page.menu'
export const Route = createFileRoute('/_admin/system/menu')({
  validateSearch: menuSearch,
  component: Menus,
})
