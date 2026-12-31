import { expect, expectTypeOf, test } from 'vitest'
import { type createUser, type updateUser, userSchema } from '@/api/system/user'
import { createUserInput, updateUserInput, userFormValues } from './schema.user'

test('编辑只改昵称时保留原始部门、角色和头像，主动移除才清空角色', () => {
  const id = '9876543210987654321'
  const row = userSchema.parse({
    id: 1,
    username: 'sample',
    nickname: '原昵称',
    avatar: 'https://example.org/user.png',
    dept_id: id,
    status: 1,
    is_staff: false,
    is_superuser: false,
    is_multi_login: false,
    join_time: '2026-01-01',
    roles: [{ id, name: '外部角色' }],
  })
  const values = userFormValues(row)
  values.nickname = '新昵称'
  expect(updateUserInput(values, row)).toMatchObject({
    nickname: '新昵称',
    avatar: row.avatar,
    dept_id: id,
    role_ids: [id],
  })
  expect(updateUserInput(values, row)).not.toHaveProperty('password')
  values.role_ids = []
  expect(updateUserInput(values, row).role_ids).toEqual([])
})

test('编辑时昵称是字符串，新建时空昵称交由后端生成', () => {
  const row = userSchema.parse({
    id: 1,
    username: 'user',
    nickname: '用户',
    status: 1,
    is_staff: false,
    is_superuser: false,
    is_multi_login: false,
    join_time: '2026-01-01',
    roles: [],
  })
  const values = userFormValues(row)
  values.nickname = ' '
  expect(updateUserInput(values, row).nickname).toBe('')
  expect(createUserInput({ ...values, dept_id: 7 }).nickname).toBeNull()
})

test('新增与编辑用户使用各自的请求契约', () => {
  type Create = Parameters<typeof createUser>[0]
  type Edit = Parameters<typeof updateUser>[1]
  expectTypeOf<Edit>().not.toExtend<Create>()
  expectTypeOf<Create>().not.toExtend<Edit>()
  expectTypeOf<Create['password']>().toEqualTypeOf<string>()
  expectTypeOf<null>().not.toExtend<Create['dept_id']>()
  expectTypeOf<Edit['nickname']>().toEqualTypeOf<string>()
  const input = {
    ...userFormValues(),
    username: ' demo ',
    dept_id: 7,
    password: ' sample ',
  }
  const data = createUserInput(input)
  expect(data).toMatchObject({
    username: 'demo',
    dept_id: 7,
    password: ' sample ',
  })
  expect(data).not.toHaveProperty('avatar')
})
