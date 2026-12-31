import { createContext, useContext } from 'react'
export const ResolvedTheme = createContext<'light' | 'dark'>('light')
export function useResolvedTheme() {
  return useContext(ResolvedTheme)
}
