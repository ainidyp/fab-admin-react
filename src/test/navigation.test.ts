import { expect, test } from 'vitest'
import { findPage, readNavigation } from '@/navigation/menu'

test('菜单按后端排序并保留自定义名称，超管接口需额外授权', () => {
  const menus = [
    {
      id: 101,
      type: 1,
      path: '/system/user',
      component: '/system/user/index',
      meta: { title: '成员管理' },
    },
    {
      id: 102,
      type: 1,
      path: '/monitor/server',
      component: '/monitor/server/index',
      meta: { title: 'page.menu.server' },
    },
    {
      id: 103,
      type: 1,
      path: '/system/dept',
      component: '/system/dept/index',
      meta: { title: 'page.menu.sysDept' },
    },
  ]
  expect(readNavigation(menus).visible.map((page) => page.title)).toEqual([
    '成员管理',
    '部门管理',
  ])
  expect(readNavigation(menus, true).visible.map((page) => page.title)).toEqual(
    ['成员管理', '服务监控', '部门管理'],
  )
})

const workspace = {
  id: 104,
  type: 1,
  path: '/workspace',
  component: '/dashboard/workspace/index',
  meta: { title: 'page.dashboard.workspace' },
}

test('按页面精确匹配授权，隐藏的个人中心可以从账户菜单访问', () => {
  const nav = readNavigation([
    null,
    { id: 1, type: 0, meta: { title: 'Dashboard' }, children: [workspace] },
    {
      id: 105,
      type: 1,
      path: '/profile',
      component: '/_core/profile/index',
      meta: { title: 'Profile', hideInMenu: true },
    },
  ])
  expect(Object.keys(nav.byPath)).toEqual(['/workspace', '/profile'])
  expect(nav.visible.map((item) => item.path)).toEqual(['/workspace'])
})

test('已禁用的上级菜单和未注册的页面不授权', () => {
  const nav = readNavigation([
    {
      id: 1,
      type: 0,
      meta: { title: 'Dashboard', menuVisibleWithForbidden: true },
      children: [workspace],
    },
    { ...workspace, component: '/unknown' },
    { ...workspace, path: '/workspace/other' },
  ])
  expect(nav.byPath).toEqual({})
  expect(findPage('https://example.org/')).toBeUndefined()
})

test('外链按菜单类型处理，拒绝非 HTTP 链接且不依赖项目路径前缀', () => {
  const nav = readNavigation([
    {
      id: 21,
      type: 4,
      path: '/resources/github',
      meta: { title: 'GitHub', link: 'https://github.com/' },
    },
    {
      id: 106,
      type: 4,
      path: '/fba/document',
      meta: { title: '文档', link: 'javascript:alert(1)' },
    },
    {
      id: 107,
      type: 4,
      path: '/fba/hidden',
      meta: { title: '隐藏', hideInMenu: true, link: 'https://example.org/' },
    },
  ])
  expect(nav.byPath).toEqual({})
  expect(nav.tree).toMatchObject([
    { kind: 'link', title: 'GitHub', url: 'https://github.com/' },
    { kind: 'unavailable', title: '文档' },
  ])
})

test('菜单保留目录层级、图标和同级顺序，插件与数据权限均按实际父级显示', () => {
  const nav = readNavigation([
    {
      id: 4,
      type: 0,
      meta: { title: 'page.menu.system', icon: 'eos-icons:admin' },
      children: [
        {
          id: 21,
          type: 0,
          meta: { title: '授权范围' },
          children: [
            {
              id: 22,
              type: 1,
              path: '/system/data-scope',
              component: '/system/data-permission/scope/index',
              meta: { title: 'page.menu.sysDataScope' },
            },
            {
              id: 23,
              type: 1,
              path: '/system/data-rule',
              component: '/system/data-permission/rule/index',
              meta: { title: 'page.menu.sysDataRule' },
            },
          ],
        },
        {
          id: 24,
          type: 1,
          path: '/plugins/config',
          component: '/plugins/config/views/index',
          meta: { title: 'config.menu' },
        },
      ],
    },
    workspace,
  ])
  expect(nav.tree[0]).toMatchObject({
    title: '系统管理',
    icon: 'eos-icons:admin',
    children: [
      {
        title: '授权范围',
        children: [{ title: '数据范围' }, { title: '数据规则' }],
      },
      { title: '参数配置' },
    ],
  })
  expect(nav.visible.map((page) => page.path)).toEqual([
    '/system/data-scope',
    '/system/data-rule',
    '/plugins/config',
    '/workspace',
  ])
  expect(
    nav.byPath['/system/data-scope']?.parents.map((parent) => parent.title),
  ).toEqual(['系统管理', '授权范围'])
  expect(nav.landing?.path).toBe('/workspace')
})

test('隐藏目录只隐藏入口，禁用、按钮和未知组件均不授予页面访问权', () => {
  const nav = readNavigation([
    {
      id: 25,
      type: 0,
      meta: { title: '后台', hideInMenu: true },
      children: [workspace],
    },
    { id: 40, type: 2, meta: { title: '操作' } },
    { ...workspace, component: 'unregistered' },
  ])
  expect(nav.tree.map((item) => item.kind)).toEqual(['unavailable'])
  expect(nav.visible).toHaveLength(0)
  expect(Object.keys(nav.byPath)).toEqual(['/workspace'])
})

test('内嵌页面只接受后端授权的菜单标识和地址', () => {
  const nav = readNavigation([
    {
      type: 3,
      id: '987654321012345678',
      path: '/docs',
      meta: { title: '接口文档', iframeSrc: 'https://example.org/docs' },
    },
    {
      type: 3,
      id: 2,
      path: '/unknown',
      meta: { title: '非法地址', iframeSrc: 'data:text/html,bad' },
    },
    {
      type: 3,
      id: 3,
      path: '/disabled',
      meta: {
        title: '禁用',
        iframeSrc: 'https://example.org/',
        menuVisibleWithForbidden: true,
      },
    },
  ])
  expect(Object.values(nav.byPath)).toMatchObject([
    {
      path: '/embed/987654321012345678',
      title: '接口文档',
      url: 'https://example.org/docs',
    },
  ])
  expect(nav.tree.some((item) => item.kind === 'link')).toBe(false)
})

test('不根据 children 或 link 将未登记类型推断为可访问菜单', () => {
  const nav = readNavigation([
    {
      ...workspace,
      type: 99,
      children: [workspace],
      meta: { title: '未知', link: 'https://example.org/' },
    },
  ])
  expect(nav.byPath).toEqual({})
  expect(nav.tree).toMatchObject([{ kind: 'unavailable' }])
  expect(() =>
    readNavigation([
      { id: 1, meta: { title: '无类型' }, children: [workspace] },
    ]),
  ).toThrow()
})
