type Branch<T> = { id: string | number; children?: T[] | null }
type View = {
  exclude?: string | number
}

export function flattenTree<T extends Branch<T>>(
  nodes: T[],
  view: View = {},
  level = 0,
): { node: T; level: number }[] {
  return nodes.flatMap((node) => {
    if (node.id === view.exclude) return []
    const children = node.children ?? []
    return [{ node, level }, ...flattenTree<T>(children, view, level + 1)]
  })
}
