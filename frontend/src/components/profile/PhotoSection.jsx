import { useEffect, useRef, useState } from 'react'
import { deletePhoto, uploadPhoto } from '../../api/profileApi.js'
import Alert from '../ui/Alert.jsx'
import Button from '../ui/Button.jsx'
import Dialog from '../ui/Dialog.jsx'
import Avatar from './Avatar.jsx'

const MAX_BYTES = 2 * 1024 * 1024
const ACCEPTED = ['image/jpeg', 'image/png', 'image/webp']

/** Shows the avatar with Change / Remove; a picked file is previewed (centre-cropped circle) before upload. */
export default function PhotoSection({ profile, onChange }) {
  const inputRef = useRef(null)
  const [preview, setPreview] = useState(null) // { file, url }
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => () => preview && URL.revokeObjectURL(preview.url), [preview])

  function pick(event) {
    const file = event.target.files?.[0]
    event.target.value = '' // allow re-picking the same file
    setError('')
    if (!file) return
    if (!ACCEPTED.includes(file.type)) return setError('Use a JPG, PNG or WebP image.')
    if (file.size > MAX_BYTES) return setError('Photos can be at most 2 MB.')
    setPreview({ file, url: URL.createObjectURL(file) })
  }

  async function save() {
    setBusy(true)
    try {
      onChange(await uploadPhoto(preview.file))
      setPreview(null)
    } catch (e) {
      setError(e.message)
      setPreview(null)
    } finally {
      setBusy(false)
    }
  }

  async function remove() {
    setBusy(true)
    setError('')
    try {
      await deletePhoto()
      onChange({ ...profile, photoVersion: null })
    } catch (e) {
      setError(e.message)
    } finally {
      setBusy(false)
    }
  }

  const memberSince = new Intl.DateTimeFormat(undefined, { month: 'long', year: 'numeric' }).format(new Date(profile.memberSince))

  return (
    <div className="flex flex-col items-center gap-5 text-center sm:flex-row sm:text-left">
      <Avatar name={profile.fullName} photoVersion={profile.photoVersion} size="size-24" textSize="text-3xl" />
      <div className="min-w-0 flex-1">
        <h1 className="truncate text-2xl font-bold text-ink">{profile.fullName}</h1>
        <p className="text-base text-muted">{profile.phone} · Member since {memberSince}</p>
        <div className="mt-3 flex flex-wrap justify-center gap-2 sm:justify-start">
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            disabled={busy}
            className="h-11 rounded-lg border border-ink/15 px-4 text-base font-semibold text-accent hover:border-brand-600 focus-visible:outline-3 focus-visible:outline-gold-400 disabled:opacity-60"
          >
            {profile.photoVersion ? 'Change photo' : 'Add photo'}
          </button>
          {profile.photoVersion && (
            <button
              type="button"
              onClick={remove}
              disabled={busy}
              className="h-11 rounded-lg px-4 text-base font-semibold text-danger hover:bg-danger-bg focus-visible:outline-3 focus-visible:outline-gold-400 disabled:opacity-60"
            >
              Remove
            </button>
          )}
          <input ref={inputRef} type="file" accept={ACCEPTED.join(',')} onChange={pick} className="sr-only" tabIndex={-1} aria-hidden="true" />
        </div>
        {error && <div className="mt-3"><Alert>{error}</Alert></div>}
      </div>

      {preview && (
        <Dialog title="New profile photo" onClose={() => setPreview(null)}>
          <div className="space-y-5 text-center">
            <img src={preview.url} alt="Preview of your new profile photo" className="mx-auto size-48 rounded-full object-cover" />
            <p className="text-base text-muted">We’ll crop the centre of your photo into a circle.</p>
            <Button type="button" onClick={save} loading={busy} loadingText="Uploading…">Save photo</Button>
          </div>
        </Dialog>
      )}
    </div>
  )
}
