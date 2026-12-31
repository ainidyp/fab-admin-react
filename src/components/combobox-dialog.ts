// Radix 在捕获阶段监听 Escape；展开时由 Base UI 先关闭候选列表。
export function preserveDialogOnEscape(event: KeyboardEvent) {
  if (
    event.target instanceof Element &&
    event.target.matches('[role="combobox"][aria-expanded="true"]')
  )
    event.preventDefault()
}
