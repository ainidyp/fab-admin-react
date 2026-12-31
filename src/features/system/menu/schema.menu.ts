import type { MenuInput, MenuItem } from '@/api/system/menu'
import type { Id } from '@/lib/http/schema'
export const menuTypes = ['目录', '菜单', '按钮', '内嵌页面', '外链']
export function menuFormValues(row?: MenuItem, parent?: Id) {
  return {
    name: row?.name ?? '',
    title: row?.title ?? '',
    type: row?.type ?? 1,
    parent_id: row?.parent_id ?? parent ?? null,
    path: row?.path ?? '',
    icon: row?.icon ?? '',
    component: row?.component ?? '',
    link: row?.link ?? '',
    perms: row?.perms ?? '',
    sort: String(row?.sort ?? 0),
    status: row?.status ?? 1,
    display: row?.display !== 0,
    cache: row?.cache === 1,
    remark: row?.remark ?? '',
  }
}

export function menuInput(
  values: ReturnType<typeof menuFormValues>,
  row?: MenuItem,
): MenuInput {
  const button = values.type === 2
  const unchanged = values.type === row?.type
  const text = (v: string) => v.trim() || null
  return {
    name: values.name.trim(),
    title: values.title.trim(),
    type: values.type,
    parent_id: values.parent_id,
    status: values.status,
    sort: Number(values.sort),
    path: button && !unchanged ? null : text(values.path),
    icon: button && !unchanged ? null : text(values.icon),
    component:
      (values.type === 0 || button) && !unchanged
        ? null
        : text(values.component),
    link: values.type < 3 && !unchanged ? null : text(values.link),
    perms: text(values.perms),
    display: Number((!button || unchanged) && values.display),
    cache: Number((!button || unchanged) && values.cache),
    remark: text(values.remark),
  }
}
