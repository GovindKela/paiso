import { useEffect, useState } from 'react'
import { loadPhotoUrl } from './photoCache.js'

function initials(name) {
  const parts = (name ?? '').trim().split(/\s+/).filter(Boolean)
  return ((parts[0]?.[0] ?? '') + (parts.length > 1 ? parts.at(-1)[0] : '')).toUpperCase() || '?'
}

/** Profile photo, or the user's initials when there is none (or it fails to load). */
export default function Avatar({ name, photoVersion, size = 'size-10', textSize = 'text-sm', previewUrl }) {
  const [loaded, setLoaded] = useState({ version: null, url: null })

  useEffect(() => {
    if (previewUrl || !photoVersion) return
    let active = true
    loadPhotoUrl(photoVersion)
      .then((url) => active && setLoaded({ version: photoVersion, url }))
      .catch(() => active && setLoaded({ version: photoVersion, url: null }))
    return () => {
      active = false
    }
  }, [photoVersion, previewUrl])

  const src = previewUrl ?? (photoVersion && loaded.version === photoVersion ? loaded.url : null)

  return src ? (
    <img src={src} alt="" className={`${size} shrink-0 rounded-full object-cover`} />
  ) : (
    <span aria-hidden="true" className={`${size} ${textSize} flex shrink-0 items-center justify-center rounded-full bg-brand-700 font-bold text-white`}>
      {initials(name)}
    </span>
  )
}
