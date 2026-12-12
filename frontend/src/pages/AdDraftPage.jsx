import { useEffect, useState } from 'react'
import api from '../shared/api'

const fieldClass = 'mt-1 block w-full rounded-lg border border-border bg-page px-3 py-2 text-sm'
const emptyDraft = { headline: '', copy: '', destination: '' }

export default function AdDraftPage() {
  const [fields, setFields] = useState(emptyDraft)
  const [status, setStatus] = useState(null)

  // Load the saved draft from the database when the page opens.
  useEffect(() => {
    async function loadDraft() {
      try {
        const res = await api.get('/me/ad-draft')
        if (res.data.adDraft) setFields(res.data.adDraft)
      } catch {
        setStatus({ message: 'Could not load your ad draft.', error: true })
      }
    }
    loadDraft()
  }, [])

  function change(event) {
    setFields({ ...fields, [event.target.name]: event.target.value })
    setStatus(null)
  }

  async function submit(event) {
    event.preventDefault()
    try {
      await api.put('/me/ad-draft', fields)
      setStatus({ message: 'Ad draft saved.' })
    } catch (err) {
      // Show the first field error from the backend, or a general message.
      const errors = err.response?.data?.errors
      const message = errors ? Object.values(errors)[0] : 'Could not save ad draft.'
      setStatus({ message, error: true })
    }
  }

  return (
    <section className="space-y-4">
      <h1 className="text-2xl font-bold">Ad draft</h1>
      <p className="text-sm text-muted">Create a demo ad preview and save it as a draft on your account.</p>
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
