import { expect, test } from 'vitest'
import { menuTree } from '@/api/system/menu'
import { menuFormValues, menuInput } from './schema.menu'

test('切换为按钮时不提交其他菜单类型的地址与组件', () => {
  const [row] = menuTree.parse([
    {
      id: 1,
      title: 'page.menu.sysUser',
      type: 1,
      display: 1,
      cache: 0,
      sort: 0,
      status: 1,
      path: '/system/user',
      component: '/system/user/index',
      icon: 'lucide:user',
      name: 'SysUser',
      children: null,
    },
  ])
  const values = menuFormValues(row)
  expect(menuInput(values, row)).toMatchObject({
    title: row.title,
    path: row.path,
    component: row.component,
  })
  expect(
    menuInput({ ...values, type: 2, perms: 'sys:user:del' }, row),
  ).toMatchObject({
    type: 2,
    perms: 'sys:user:del',
    path: null,
    component: null,
    icon: null,
    display: 0,
  })
})
