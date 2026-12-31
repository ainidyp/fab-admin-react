import { expect, test } from 'vitest'
import type { Rule } from '@/api/system/data-rule'
import { describeValue, fieldName, modelName } from './schema.rule'

test('规则值展示使用模板说明，保留原始规则与未知编码', () => {
  const deptVariable = `\${dept_id}`
  const rule: Rule = {
    id: 1,
    name: '所属部门',
    column: '__dept_id__',
    model: 'Dept',
    operator: 0,
    expression: 6,
    value: `${deptVariable},0007`,
  }
  const variables = [{ key: deptVariable, comment: '当前登录用户部门 ID' }]
  expect(describeValue(rule, variables)).toBe('当前登录用户部门 ID、0007')
  expect(rule.value).toBe(`${deptVariable},0007`)
  expect(modelName(rule.model)).toBe('部门')
  expect(fieldName(rule.column)).toBe('部门 ID')
  expect(modelName('UnlistedModel')).toBe('UnlistedModel')
})
