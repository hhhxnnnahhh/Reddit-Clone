import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import api from '../../shared/api'
import { useAuth } from '../auth/AuthContext'

export default function PostHistory() {
  const { user } = useAuth()
  const [entries, setEntries] = useState([])
  const [loading, setLoading] = useState(true)
  const [clearing, setClearing] = useState(false)
  const [error, setError] = useState('')
  const userId = user?.id

  useEffect(() => {
    if (!userId) return
    const controller = new AbortController()
    api.get('/me/history', { signal: controller.signal })
      .then(({ data }) => {
        if (!controller.signal.aborted) setEntries(data)
      })
      .catch(() => {
        if (!controller.signal.aborted) setError('Could not load your history.')
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false)
      })
    return () => controller.abort()
  }, [userId])

  if (!user) return null

  async function clear() {
    setError('')
    setClearing(true)
    try {
      await api.delete('/me/history')
      setEntries([])
    } catch {
      setError('Could not clear your history.')
    } finally {
      setClearing(false)
    }
  }

  return (
    <section aria-label="Viewing history" className="space-y-3">
      {entries.length > 0 && (
        <button type="button" onClick={clear} disabled={clearing}
          className="rounded-lg border border-border px-3 py-2 text-sm hover:bg-surface-hover">
          {clearing ? 'Clearing...' : 'Clear History'}
        </button>
      )}
      {loading && <p role="status">Loading history...</p>}
      {error && <p role="alert">{error}</p>}
      {!loading && !error && !entries.length && <p>No viewing history yet.</p>}
      {entries.length > 0 && (
        <ul className="space-y-2">
          {entries.map(({ postId, title, communityName, viewedAt }) => (
            <li key={postId} className="rounded-lg border border-border p-3">
              <Link to={`/post/${encodeURIComponent(postId)}`} className="font-semibold hover:underline">{title}</Link>
              <p className="text-sm text-muted">r/{communityName} · {new Date(viewedAt).toLocaleString()}</p>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
