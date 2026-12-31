import type { CreateUserInput, UpdateUserInput, User } from '@/api/system/user'
export function userFormValues(row?: User) {
  return {
    username: row?.username ?? '',
    nickname: row?.nickname ?? '',
    password: '',
    phone: row?.phone ?? '',
    email: row?.email ?? '',
    dept_id: row?.dept_id ?? null,
    role_ids: row?.roles.map((role) => role.id) ?? [],
  }
}

export type UserValues = ReturnType<typeof userFormValues>
function fields(values: UserValues) {
  return {
    username: values.username.trim(),
    phone: values.phone.trim() || null,
    email: values.email.trim() || null,
    role_ids: values.role_ids,
  }
}
export function createUserInput(values: UserValues): CreateUserInput {
  if (values.dept_id === null) throw new Error('请选择所属部门')
  return {
    ...fields(values),
    nickname: values.nickname.trim() || null,
    dept_id: values.dept_id,
    password: values.password,
  }
}
export function updateUserInput(
  values: UserValues,
  row: User,
): UpdateUserInput {
  return {
    ...fields(values),
    nickname: values.nickname.trim(),
    dept_id: values.dept_id,
    avatar: row.avatar ?? null,
  }
}
