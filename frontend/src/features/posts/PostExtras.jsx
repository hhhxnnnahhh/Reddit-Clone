import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useLoginPrompt } from '../auth/LoginPromptContext'
import { postApiError, postImageUrl, voteInPoll } from '../../services/postApi'

export default function PostExtras({ post, compact = false, interactive = false, user }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [result, setResult] = useState(null)
  const requireLogin = useLoginPrompt()
  const poll = result ?? post.poll
  const total = poll?.counts.reduce((sum, value) => sum + value, 0)

  async function vote(option) {
    if (!user) return requireLogin?.('Log in to vote in this poll.')
    setError('')
    setBusy(true)
    try {
      const { data } = await voteInPoll(post.id, option)
      setResult(data.poll)
    } catch (err) {
      setError(postApiError(err))
    } finally {
      setBusy(false)
    }
  }

  if (post.type === 'link' && post.linkUrl) {
    return <a href={post.linkUrl} target="_blank" rel="noopener noreferrer" className="mt-2 block break-all text-sm text-link hover:underline">{post.linkUrl}</a>
  }
  if (post.type === 'image' && !compact) {
    return <img className="mt-3 max-h-96 w-full rounded-lg object-contain bg-page" src={postImageUrl(post.id)} alt={post.imageAlt || post.title} loading="lazy" />
  }
  if (post.type === 'repost' && post.originalPostId) {
    return <Link className="mt-2 block text-sm text-link hover:underline" to={`/post/${post.originalPostId}`}>View original post</Link>
  }
  if (post.type !== 'poll' || !poll) return null
  if (compact) return <p className="mt-2 text-sm text-muted">Poll · {total} votes</p>

  return (
    <div className="mt-3 space-y-2 rounded-lg border border-border p-3" aria-label="Poll">
      {poll.options.map((option, index) => {
        const label = `${option} · ${total ? Math.round(poll.counts[index] * 100 / total) : 0}%`
        return interactive && poll.selected === null
          ? <button key={option} type="button" disabled={busy} onClick={() => vote(index)} className="block w-full rounded-md border border-border px-3 py-2 text-left text-sm hover:bg-surface-hover">{option}</button>
          : <p className="text-sm" key={option}>{label}{poll.selected === index && ' · Your vote'}</p>
      })}
      <p className="text-xs text-muted" aria-live="polite">{total} {total === 1 ? 'vote' : 'votes'}</p>
      {error && <p role="alert" className="text-sm">{error}</p>}
    </div>
  )
}
