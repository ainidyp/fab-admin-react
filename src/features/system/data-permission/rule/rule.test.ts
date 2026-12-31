import { expect, test } from 'vitest'
import type { Rule } from '@/api/system/data-rule'
import { fieldName, modelName, variableNotes } from './schema.rule'

test('模板说明只补充匹配的变量，保留原始规则与未知编码', () => {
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
  expect(variableNotes(rule, variables)).toBe(
    `${deptVariable} · 当前登录用户部门 ID`,
  )
  expect(
    variableNotes({ ...rule, value: 'true', column: 'is_staff' }, variables),
  ).toBe('')
  expect(rule.value).toBe(`${deptVariable},0007`)
  expect(modelName(rule.model)).toBe('部门')
  expect(fieldName(rule.column)).toBe('部门 ID')
  expect(modelName('UnlistedModel')).toBe('UnlistedModel')
})
