---
name: develop-component
description: 在 FBA Admin React 开发或扩展公共 React 组件。适用于设计调用接口、泛型、受控交互、组件组合和兼容已有用法。
---

# 公共组件开发

组件负责可复用的展示和交互，调用方负责业务请求、权限和提交。能通过 `@/components/ui` 的现有属性和组合满足需要时直接使用。多个功能依赖相同的交互约定时，可将其封装在 `src/components/`，表格专用能力放在 `data-table/`。根据调用方需要控制的值、响应的事件和替换的内容设计组件接口。

## 从调用方式设计可搜索单选

示例接收不同形状的选项。调用方持有选中对象，能在联动或表单重置时设为 `null`。控件通过 `getLabel` 提供搜索与显示文本，通过 `getValue` 比较稳定标识，搜索词和浮层由 Base UI 管理。

`src/components/item-select.tsx`

```tsx
import {
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
} from '@/components/ui/combobox'

type ItemSelectProps<T extends object> = {
  label: string
  items: T[]
  value: T | null
  onValueChange: (value: T | null) => void
  getLabel: (item: T) => string
  getValue: (item: T) => string | number
  disabled?: boolean
}

export function ItemSelect<T extends object>({
  label,
  items,
  value,
  onValueChange,
  getLabel,
  getValue,
  disabled,
}: ItemSelectProps<T>) {
  return (
    <Combobox<T>
      items={items}
      value={value}
      onValueChange={onValueChange}
      itemToStringLabel={getLabel}
      itemToStringValue={(item) => String(getValue(item))}
      isItemEqualToValue={(a, b) => getValue(a) === getValue(b)}
      disabled={disabled}
    >
      <ComboboxInput
        className="pr-2"
        aria-label={label}
        placeholder={label}
        showClear
        disabled={disabled}
      />
      <ComboboxContent>
        <ComboboxEmpty>无匹配项</ComboboxEmpty>
        <ComboboxList>
          {(item: T) => (
            <ComboboxItem key={getValue(item)} value={item}>
              {getLabel(item)}
            </ComboboxItem>
          )}
        </ComboboxList>
      </ComboboxContent>
    </Combobox>
  )
}
```

在功能内使用。示例把对象传回页面，由页面决定提交哪个值。

```tsx
import { useState } from 'react'
import { ItemSelect } from '@/components/item-select'

const options = [
  { id: '01', name: '草稿' },
  { id: '02', name: '定稿' },
]

export function Selection() {
  const [selected, setSelected] = useState<(typeof options)[number] | null>(
    null,
  )
  return (
    <>
      <ItemSelect
        label="条目"
        items={options}
        value={selected}
        onValueChange={setSelected}
        getLabel={(item) => item.name}
        getValue={(item) => item.id}
      />
      <output>{selected?.id ?? '未选择'}</output>
    </>
  )
}
```

选项重新读取后即使对象引用变化，相同 ID 仍可匹配。要使用最新名称时，调用方可以持有 ID，从当前选项派生选中对象。只需要原始值时，Base UI 的 `Combobox.createItems` 也能建立值与标签的映射。加载期间保留原 ID。加载完成仍找不到原项时，给出可辨认的提示，按操作契约决定能否保留原值或需要重新选择。选项暂时缺失不等同于用户主动清空。

## 扩展已有组件

- **属性与事件**　包装现有控件可用 `ComponentProps<typeof Button>` 保留类型。透传适用的事件、无障碍属性和 ref。Radix 的 `asChild` 将行为附加给子组件，避免嵌套两个按钮。
- **组合与样式**　展示内容交给 `children` 或渲染函数。用 `import { cn } from 'cn'` 合并样式。存在稳定的尺寸、状态或外观组合时，可用 `class-variance-authority` 声明变体，保留默认行为。
- **状态控制**　外部决定值或开关时，由组件发出变化事件。需要等待异步操作成功再关闭的弹层，用普通按钮触发提交，成功后由持有者关闭。避免提前卸载错误提示和输入。
- **弹层配合**　项目 Combobox 使用 Base UI，Dialog 使用 Radix。在 Dialog 内嵌入可搜索选择时，将 `@/components/combobox-dialog` 的 `preserveDialogOnEscape` 传给 `DialogContent` 的 `onEscapeKeyDown`，让展开的选项先响应 Escape。
- **表格能力**　公共控件只接收所用的 Table 能力和状态。列宽、显隐、调序通过表格接口调整，数据查询和选中记录的业务含义由使用方决定。

## 验证调用行为

示例应能搜索、键盘选中、清空及由外部重置，选中后编号保留前导零。修改现有组件时，检查受影响的调用方式，特别是省略新属性时的行为和不同布局下的焦点、尺寸与交互。
