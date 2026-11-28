import { useState } from 'react'
import { usePosts } from '../features/posts/usePosts'
import { saveAdDraft } from '../services/demoFeatures'

const fieldClass = 'mt-1 block w-full rounded-lg border border-border bg-page px-3 py-2 text-sm'

export default function AdvertisePage() {
  const { user, account } = usePosts()
  const [fields, setFields] = useState(account.adDraft ?? { headline: '', copy: '', destination: '' })
  const [status, setStatus] = useState(null)

  function change(event) {
    setFields({ ...fields, [event.target.name]: event.target.value })
    setStatus(null)
  }

  function submit(event) {
    event.preventDefault()
    try {
      saveAdDraft(user, fields)
      setStatus({ message: 'Ad draft saved.' })
    } catch (err) {
      setStatus({ message: err.message, error: true })
    }
  }

  return (
    <section className="space-y-4">
      <h1 className="text-2xl font-bold">Advertise</h1>
      <p className="text-sm text-muted">Create a demo ad preview and save it as a draft in this browser.</p>
      <form onSubmit={submit} className="space-y-3 rounded-xl border border-border bg-surface p-4">
        <label className="block text-sm font-semibold">
          Headline
          <input className={fieldClass} name="headline" value={fields.headline} onChange={change} maxLength={100} required />
        </label>
        <label className="block text-sm font-semibold">
          Ad text
          <textarea className={fieldClass} name="copy" value={fields.copy} onChange={change} maxLength={500} required rows={3} />
        </label>
        <label className="block text-sm font-semibold">
          Destination URL
          <input className={fieldClass} name="destination" value={fields.destination} onChange={change} type="url" required />
        </label>
        {status && <p role={status.error ? 'alert' : 'status'} className="text-sm">{status.message}</p>}
        <button type="submit" className="rounded-lg bg-text px-3 py-2 text-sm font-semibold text-page">Save ad draft</button>
      </form>
      <article aria-label="Ad preview" className="rounded-xl border border-border bg-surface p-4">
        <h2 className="mb-2 text-sm font-semibold text-muted">Ad preview</h2>
        <p className="font-semibold wrap-break-word">{fields.headline || 'Your headline'}</p>
        <p className="mt-1 whitespace-pre-wrap wrap-break-word text-sm text-muted">{fields.copy || 'Your ad text'}</p>
        {fields.destination && <p className="mt-2 truncate text-xs text-muted">{fields.destination}</p>}
      </article>
    </section>
  )
}
