---
name: design-interface
description: 为 FBA Admin React 设计、改进或评价页面体验。处理信息组织、文案、视觉布局、控件选择、反馈、响应式和无障碍交互。
---

# 界面与交互设计

从用户正在做的判断出发。哪些值需要同时比较，什么信息决定下一步操作，哪些细节只在核对时需要？把高频信息放在操作发生的位置，按使用深度安排其余内容。

## 视觉与布局

对照 shadcn Admin 和项目同类页面把握密度、文字层次与操作位置。项目使用 Tailwind CSS 和 `@/components/ui` 下的 shadcn 组件。沿用全局主题变量与组件变体，使用 `text-foreground`、`text-muted-foreground`、`bg-background`、`text-destructive` 等语义色。状态同时给出可读文字。需要取实际明暗模式时可用 `@/hooks/use-resolved-theme` 的 `useResolvedTheme()`。

管理区内容已建立容器。窗口不变时，侧栏仍会改变可用空间。按内容区宽度决定并排、换行和滚动，使用 `@lg:` 等容器变体处理局部布局。

下面是一条可展开的摘要。名称和状态用于快速识别，完整说明保留在详情中。窄容器内操作另起一行，详情内容独立滚动。

```tsx
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet'

type SummaryProps = { name: string; status: string; description: string }

export function Summary({ name, status, description }: SummaryProps) {
  return (
    <section className="@container rounded-lg border p-4">
      <div className="flex flex-col items-start gap-3 @lg:flex-row @lg:items-center">
        <h2 className="min-w-0 flex-1 font-medium wrap-anywhere">{name}</h2>
        <Badge variant="outline">{status}</Badge>
        <Sheet>
          <SheetTrigger asChild>
            <Button
              type="button"
              variant="outline"
              aria-label={`查看${name}详情`}
            >
              详情
            </Button>
          </SheetTrigger>
          <SheetContent className="w-full sm:max-w-lg">
            <SheetHeader>
              <SheetTitle className="wrap-anywhere">{name}</SheetTitle>
              <SheetDescription>{status}</SheetDescription>
            </SheetHeader>
            <div className="min-h-0 overflow-y-auto px-4 pb-4 wrap-anywhere whitespace-pre-wrap">
              {description}
            </div>
          </SheetContent>
        </Sheet>
      </div>
    </section>
  )
}
```

如果说明是主要判断依据，应在摘要中直接呈现关键内容。只有一个值需要展开时，Popover 往往比独立详情更方便。

## 选择信息表达方式

| 用户任务       | 设计与项目支持                                                                                                                                                                                                     |
| -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 检索记录       | `page-title` 标出页面，主要操作靠近标题。`filter-bar` 的直接子表单将查询与重置按钮组放在末尾，便于窄屏换行                                                                                                         |
| 比较多条记录   | 能独立比较的值分列，统一时间格式、单位和精度。明确排序、筛选、勾选作用于本页还是完整结果                                                                                                                           |
| 阅读宽表       | 用 `@container/table` 包裹 `management-table`，让横向滚动留在表内。表头和单元格按固定方向配对使用 `sticky-start` 或 `sticky-end`，行操作用 `table-actions`。固定区挤占主要内容时，保留高频动作，将次要动作收进菜单 |
| 核对长文本     | `TextCell` 的 `children` 显示摘要，`value` 提供全文，`description` 补充说明。敏感信息在弹层、标题和无障碍名称中也要保持遮蔽                                                                                        |
| 阅读指标与趋势 | 标出时间范围、单位和口径。图表与同源明细使用一致的记录范围，提示中能核对具体值                                                                                                                                     |
| 核对多组字段   | `detail-list` 配合 `dl`、`dt` 和 `dd` 组织名称和值。技术标识和表达式可保留原文，在需要处解释含义                                                                                                                   |

## 输入、反馈与恢复

少量固定选项可用 NativeSelect，需要检索或多选时用 Combobox。短操作就地完成，需要集中编辑时用 Dialog。`dialog-form` 配合 `dialog-body` 让长表单正文滚动，保留底部操作。字段提示与输入建立关联，提交失败保留可修正的内容。

按钮用动作说明结果，同一操作在不同位置保持用词一致。需要确认时用 AlertDialog 写清作用对象、范围和后果。区分读取中、空结果和失败，重试入口靠近出错的区域。只在结果得到确认后反馈成功。

在实际页面验证本次改动影响的行为。文案调整检查含义和显示效果，布局调整关注内容长度、侧栏开合和窄屏下的可用空间，配色调整检查相关主题下的辨识度。交互调整重点检查操作反馈和键盘焦点。例如，验证弹窗内的下拉选择时，展开选项后按 Escape 应先收起选项，焦点仍在弹窗内。
