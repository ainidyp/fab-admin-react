import { json } from '@codemirror/lang-json'
import CodeMirror, { EditorView } from '@uiw/react-codemirror'
import { useMemo } from 'react'
import { useResolvedTheme } from '@/hooks/use-resolved-theme'
export default function JsonEditor({
  value,
  labelId,
  onChange,
}: {
  value: string
  labelId: string
  onChange: (text: string) => void
}) {
  const theme = useResolvedTheme()
  const extensions = useMemo(
    () => [
      json(),
      EditorView.lineWrapping,
      EditorView.contentAttributes.of({ 'aria-labelledby': labelId }),
    ],
    [labelId],
  )
  return (
    <CodeMirror
      className="overflow-hidden rounded-md border border-input text-sm shadow-xs focus-within:ring-2 focus-within:ring-ring/50"
      minHeight="5.5rem"
      maxHeight="14rem"
      extensions={extensions}
      value={value}
      onChange={onChange}
      theme={theme}
      basicSetup={{
        lineNumbers: false,
        foldGutter: false,
        highlightActiveLine: false,
      }}
    />
  )
}
