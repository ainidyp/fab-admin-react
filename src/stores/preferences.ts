import { create } from 'zustand'
import { persist } from 'zustand/middleware'

type Theme = 'light' | 'dark' | 'system'
type Preferences = {
  theme: Theme
  sidebarCollapsed: boolean
  setTheme: (theme: Theme) => void
  setSidebarCollapsed: (collapsed: boolean) => void
}
const key = 'fba-admin.preferences'
const defaults = { theme: 'light' as const, sidebarCollapsed: false }

export const usePreferences = create<Preferences>()(
  persist(
    (set) => ({
      ...defaults,
      setTheme: (theme) => set({ theme }),
      setSidebarCollapsed: (sidebarCollapsed) => set({ sidebarCollapsed }),
    }),
    {
      name: key,
      partialize: ({ theme, sidebarCollapsed }) => ({
        theme,
        sidebarCollapsed,
      }),
    },
  ),
)

export function syncPreferences(event: StorageEvent) {
  if (event.key === key || event.key === null)
    void usePreferences.persist.rehydrate()
}
