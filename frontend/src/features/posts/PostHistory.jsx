import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import api from '../../shared/api'
import { useCommunityApi } from '../communities/useCommunities'
import { clearPostHistory } from '../../services/postStore'
import { usePosts } from './usePosts'

export default function PostHistory() {
  const { posts, account, user } = usePosts()
  const [entries, setEntries] = useState([])
  const [loading, setLoading] = useState(useCommunityApi)
  const [clearing, setClearing] = useState(false)
  const [error, setError] = useState('')
  const userId = user?.id

  useEffect(() => {
    if (!useCommunityApi || !userId) return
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

  const views = useCommunityApi ? entries : account.history.map(({ id, viewedAt }) => ({ postId: id, viewedAt }))
  const visible = views.flatMap((view) => {
    const local = posts.find(({ id }) => id === view.postId)
    const title = view.title ?? local?.title
    if (!title) return []
    return [{ ...view, title, community: view.communityName ? `r/${view.communityName}` : local?.community }]
  })

  async function clear() {
    setError('')
    setClearing(true)
    try {
      if (useCommunityApi) {
        await api.delete('/me/history')
        setEntries([])
      } else {
        clearPostHistory(user)
      }
    } catch {
      setError('Could not clear your history.')
    } finally {
      setClearing(false)
    }
  }

  return (
    <section aria-label="Viewing history" className="space-y-3">
      {views.length > 0 && (
        <button type="button" onClick={clear} disabled={clearing}
          className="rounded-lg border border-border px-3 py-2 text-sm hover:bg-surface-hover">
          {clearing ? 'Clearing...' : 'Clear History'}
        </button>
      )}
      {loading && <p role="status">Loading history...</p>}
      {error && <p role="alert">{error}</p>}
      {!loading && !error && !visible.length && <p>No viewing history yet.</p>}
      {visible.length > 0 && (
        <ul className="space-y-2">
          {visible.map(({ postId, title, community, viewedAt }) => (
            <li key={postId} className="rounded-lg border border-border p-3">
              <Link to={`/post/${encodeURIComponent(postId)}`} className="font-semibold hover:underline">{title}</Link>
              <p className="text-sm text-muted">{community} · {new Date(viewedAt).toLocaleString()}</p>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
