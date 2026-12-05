import { createContext, useContext } from 'react'

export const AuthContext = createContext(null)

/** @returns {{ status: 'loading' | 'authenticated' | 'unauthenticated', user: object | null, login: Function, logout: Function }} */
export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth must be used inside <AuthProvider>')
  return context
}
