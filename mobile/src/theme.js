import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import { StyleSheet, useColorScheme } from 'react-native'
import * as Keychain from 'react-native-keychain'

// Same palette as the website (frontend/src/index.css), light and dark.
export const palettes = {
  light: {
    brand50: '#eef7f4', brand100: '#d5ece4', brand600: '#157a66', brand700: '#0f5c4d', brand800: '#0b463b',
    gold300: '#f4c95d', gold400: '#e9b23a', goldSoft: 'rgba(244,201,93,0.30)',
    paper: '#f7f5ef', surface: '#ffffff', ink: '#1c2421', muted: '#55615c', accent: '#0f5c4d',
    danger: '#b42318', dangerBg: '#fdecea', success: '#146c43', successBg: '#e6f4ec', warning: '#b45309', warningBg: 'rgba(180,83,9,0.10)',
    border: 'rgba(28,36,33,0.10)', borderStrong: 'rgba(28,36,33,0.15)', inputBorder: 'rgba(28,36,33,0.20)', dashed: 'rgba(28,36,33,0.20)',
    bar: '#0d8a6a', grid: '#e7e7e7', axis: '#c2c2c2', tick: '#666666',
  },
  dark: {
    brand50: '#16302a', brand100: '#1e4038', brand600: '#34a487', brand700: '#13705c', brand800: '#0f5c4d',
    gold300: '#f4c95d', gold400: '#e9b23a', goldSoft: 'rgba(244,201,93,0.18)',
    paper: '#0e1412', surface: '#172019', ink: '#e6ece9', muted: '#9aa8a2', accent: '#6fd3b5',
    danger: '#f0776c', dangerBg: '#3a1714', success: '#4cc38a', successBg: '#12301f', warning: '#e6a23c', warningBg: 'rgba(230,162,60,0.12)',
    border: 'rgba(230,236,233,0.10)', borderStrong: 'rgba(230,236,233,0.15)', inputBorder: 'rgba(230,236,233,0.20)', dashed: 'rgba(230,236,233,0.20)',
    bar: '#2fb08e', grid: '#2c3631', axis: '#46524c', tick: '#9aa8a2',
  },
}

// shortcut: the theme choice is kept in the Keystore (react-native-keychain is already installed);
// switch to AsyncStorage if more non-secret settings need saving on the phone.
const STORE = { service: 'paiso.theme' }
const OPTIONS = ['system', 'light', 'dark']
const ThemeContext = createContext(null)

export function ThemeProvider({ children }) {
  const system = useColorScheme()
  const [preference, setPreferenceState] = useState('system')

  useEffect(() => {
    Keychain.getGenericPassword(STORE)
      .then((saved) => saved && OPTIONS.includes(saved.password) && setPreferenceState(saved.password))
      .catch(() => {})
  }, [])

  const resolved = preference === 'dark' || (preference === 'system' && system === 'dark') ? 'dark' : 'light'
  const value = useMemo(
    () => ({
      preference,
      resolved,
      c: palettes[resolved],
      setPreference(next) {
        setPreferenceState(next)
        Keychain.setGenericPassword('theme', next, STORE).catch(() => {}) // still applies for this session
      },
    }),
    [preference, resolved],
  )
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
}

export const useTheme = () => useContext(ThemeContext)

/** `const useStyles = makeStyles((c) => ({ ... }))`: styles rebuilt only when the theme changes. */
export function makeStyles(factory) {
  return function useStyles() {
    const { c } = useTheme()
    return useMemo(() => StyleSheet.create(factory(c)), [c])
  }
}
