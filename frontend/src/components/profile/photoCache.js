import { getPhotoBlob } from '../../api/profileApi.js'

// One object URL per photo version, shared by the header avatar and the Profile page,
// so the image is fetched once and old blob URLs are released.
let cached = { version: null, promise: null, url: null }

/** @returns {Promise<string>} a blob: URL for the given photo version */
export function loadPhotoUrl(version) {
  if (cached.version !== version) {
    if (cached.url) URL.revokeObjectURL(cached.url)
    const entry = { version, url: null, promise: null }
    entry.promise = getPhotoBlob(version).then((blob) => {
      entry.url = URL.createObjectURL(blob)
      return entry.url
    })
    entry.promise.catch(() => {
      if (cached === entry) cached = { version: null, promise: null, url: null }
    })
    cached = entry
  }
  return cached.promise
}

export function clearPhotoCache() {
  if (cached.url) URL.revokeObjectURL(cached.url)
  cached = { version: null, promise: null, url: null }
}
