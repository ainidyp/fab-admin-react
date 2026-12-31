import { useEffect, useLayoutEffect, useSyncExternalStore } from 'react'
import { Toaster } from 'sonner'
import { ResolvedTheme } from '@/hooks/use-resolved-theme'
import { syncPreferences, usePreferences } from '@/stores/preferences'

const media = '(prefers-color-scheme: dark)'
function watchSystemTheme(change: () => void) {
  const system = matchMedia(media)
  system.addEventListener('change', change)
  return () => system.removeEventListener('change', change)
}
function systemDark() {
  return matchMedia(media).matches
}

export function Appearance({ children }: { children: React.ReactNode }) {
  const theme = usePreferences((s) => s.theme)
  const prefersDark = useSyncExternalStore(watchSystemTheme, systemDark)
  const dark = theme === 'system' ? prefersDark : theme === 'dark'
  useLayoutEffect(() => {
    document.documentElement.classList.toggle('dark', dark)
  }, [dark])
  useEffect(() => {
    window.addEventListener('storage', syncPreferences)
    return () => window.removeEventListener('storage', syncPreferences)
  }, [])
  const resolved = dark ? 'dark' : 'light'
  return (
    <ResolvedTheme value={resolved}>
      {children}
      <Toaster theme={resolved} closeButton position="bottom-right" />
    </ResolvedTheme>
  )
}
