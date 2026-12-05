import { createContext, useContext } from 'react'

// Saved per device. Keep the key and values in sync with the inline script in index.html.
export const THEME_STORAGE_KEY = 'paiso-theme'
export const THEME_OPTIONS = ['system', 'light', 'dark']

export const ThemeContext = createContext(null)

/** @returns {{ preference: 'system' | 'light' | 'dark', resolved: 'light' | 'dark', setPreference: Function }} */
export function useTheme() {
  const context = useContext(ThemeContext)
  if (!context) throw new Error('useTheme must be used inside <ThemeProvider>')
  return context
}

export function readStoredPreference() {
  try {
    const value = localStorage.getItem(THEME_STORAGE_KEY)
    return THEME_OPTIONS.includes(value) ? value : 'system'
  } catch {
    return 'system' // storage blocked (e.g. strict privacy mode)
  }
}

export const systemPrefersDark = () => window.matchMedia('(prefers-color-scheme: dark)').matches
