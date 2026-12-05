import { useCallback, useEffect, useMemo, useState } from 'react'
import { login as apiLogin, logout as apiLogout, refreshSession } from '../api/authApi.js'
import { clearPhotoCache } from '../components/profile/photoCache.js'
import { AuthContext } from './authContext.js'

export default function AuthProvider({ children }) {
  const [session, setSession] = useState({ status: 'loading', user: null })

  // On page load, try to restore the session from the HttpOnly refresh cookie.
  useEffect(() => {
    let active = true
    refreshSession()
      .then((user) => active && setSession({ status: 'authenticated', user }))
      .catch(() => active && setSession({ status: 'unauthenticated', user: null }))
    return () => {
      active = false
    }
  }, [])

  const login = useCallback(async (phone, password) => {
    const user = await apiLogin(phone, password)
    setSession({ status: 'authenticated', user })
    return user
  }, [])

  const logout = useCallback(async () => {
    await apiLogout()
    clearPhotoCache()
    setSession({ status: 'unauthenticated', user: null })
  }, [])

  /** Keeps the header (name, photo) in sync after profile edits. */
  const updateUser = useCallback((changes) => {
    setSession((s) => (s.user ? { ...s, user: { ...s.user, ...changes } } : s))
  }, [])

  const value = useMemo(() => ({ ...session, login, logout, updateUser }), [session, login, logout, updateUser])
  return <AuthContext value={value}>{children}</AuthContext>
}
