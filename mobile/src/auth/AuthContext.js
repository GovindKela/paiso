import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import * as client from '../api/client'

const AuthContext = createContext(null)

export function useAuth() {
  return useContext(AuthContext)
}

/** Session state for the whole app; restores the login from the Keystore on launch. */
export function AuthProvider({ children }) {
  const [session, setSession] = useState({ status: 'loading', user: null })

  const signOut = useCallback(async () => {
    await client.logout()
    setSession({ status: 'signedOut', user: null })
  }, [])

  useEffect(() => {
    client.setSessionExpiredHandler(() => setSession({ status: 'signedOut', user: null }))
    client
      .refreshSession()
      .then((user) => setSession({ status: 'signedIn', user }))
      .catch(() => setSession({ status: 'signedOut', user: null }))
  }, [])

  const value = useMemo(
    () => ({
      ...session,
      async signIn(phone, password) {
        const user = await client.login(phone, password)
        setSession({ status: 'signedIn', user })
        return user
      },
      signOut,
      updateUser: (changes) => setSession((s) => ({ ...s, user: { ...s.user, ...changes } })),
    }),
    [session, signOut],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
