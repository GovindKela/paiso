import { useFocusEffect } from '@react-navigation/native'
import { useCallback, useRef, useState } from 'react'

/**
 * Loads data when the screen comes into view and whenever `deps` change (tabs stay mounted, so
 * focusing a tab refetches, like opening the page on the website). Drops out-of-date responses.
 * A 401 is handled by the API client (it ends the session), so it isn't shown as an error.
 */
export function useLoader(fetcher, deps) {
  const [data, setData] = useState(null)
  const [error, setError] = useState('')
  const requestId = useRef(0)

  const load = useCallback(async () => {
    const id = ++requestId.current
    try {
      const result = await fetcher()
      if (id !== requestId.current) return
      setData(result)
      setError('')
    } catch (e) {
      if (id === requestId.current && e.status !== 401) setError(e.message)
    }
  }, deps) // eslint-disable-line react-hooks/exhaustive-deps -- callers pass what `fetcher` depends on

  useFocusEffect(
    useCallback(() => {
      load()
    }, [load]),
  )

  return { data, setData, error, reload: load }
}
