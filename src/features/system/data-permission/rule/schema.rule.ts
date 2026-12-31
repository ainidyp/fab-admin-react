import type { Descriptor, Rule } from '@/api/system/data-rule'
export const expressions = [
  '等于',
  '不等于',
  '大于',
  '大于等于',
  '小于',
  '小于等于',
  '包含于',
  '不包含于',
]

const models: Record<string, string> = {
  __ALL__: '全部模型',
  Dept: '部门',
  User: '用户',
  Role: '角色',
  Menu: '菜单',
  DataRule: '数据规则',
  DataScope: '数据范围',
  LoginLog: '登录日志',
  OperaLog: '操作日志',
  TaskScheduler: '定时任务',
  Task: '任务',
  TaskExtended: '任务结果',
  TaskSet: '任务组',
  DictType: '字典类型',
  DictData: '字典项',
  Notice: '通知公告',
  Config: '参数配置',
  UserSocial: '第三方账号',
  UserPasswordHistory: '密码历史',
}

const fields: Record<string, string> = {
  __dept_id__: '部门 ID',
  __created_by__: '创建者',
  id: '编号',
  name: '名称',
  username: '用户名',
  nickname: '昵称',
  dept_id: '部门 ID',
  parent_id: '上级 ID',
  is_superuser: '超级管理员',
  is_staff: '后台操作',
  is_multi_login: '多端登录',
  status: '状态',
  created_time: '创建时间',
  updated_time: '更新时间',
  join_time: '加入时间',
  last_login_time: '最近登录',
}

export function modelName(key: string) {
  return Object.hasOwn(models, key) ? models[key] : key
}
export function fieldName(key: string) {
  return Object.hasOwn(fields, key) ? fields[key] : key
}

export function describeValue(rule: Rule, variables: Descriptor[]) {
  function label(value: string) {
    if (
      rule.model === 'User' &&
      ['is_superuser', 'is_staff', 'is_multi_login'].includes(rule.column)
    ) {
      if (value === '1' || value === 'true') return '是'
      if (value === '0' || value === 'false') return '否'
    }
    return variables.find((item) => item.key === value)?.comment || value
  }
  return rule.expression === 6 || rule.expression === 7
    ? rule.value
        .split(',')
        .map((item) => label(item.trim()))
        .join('、')
    : label(rule.value)
}
