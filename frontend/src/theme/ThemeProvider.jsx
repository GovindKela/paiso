import { useEffect, useMemo, useState } from 'react'
import { readStoredPreference, systemPrefersDark, THEME_STORAGE_KEY, ThemeContext } from './theme.js'

export default function ThemeProvider({ children }) {
  const [preference, setPreferenceState] = useState(readStoredPreference)
  const [systemDark, setSystemDark] = useState(systemPrefersDark)

  // Follow the device setting live while the preference is "system".
  useEffect(() => {
    const query = window.matchMedia('(prefers-color-scheme: dark)')
    const onChange = (e) => setSystemDark(e.matches)
    query.addEventListener('change', onChange)
    return () => query.removeEventListener('change', onChange)
  }, [])

  const resolved = preference === 'dark' || (preference === 'system' && systemDark) ? 'dark' : 'light'

  useEffect(() => {
    document.documentElement.classList.toggle('dark', resolved === 'dark')
  }, [resolved])

  const value = useMemo(
    () => ({
      preference,
      resolved,
      setPreference(next) {
        setPreferenceState(next)
        try {
          localStorage.setItem(THEME_STORAGE_KEY, next)
        } catch {
          // storage blocked; the choice still applies for this visit
        }
      },
    }),
    [preference, resolved],
  )

  return <ThemeContext value={value}>{children}</ThemeContext>
}
