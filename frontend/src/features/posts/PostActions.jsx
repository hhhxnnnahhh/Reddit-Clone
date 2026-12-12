import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Bookmark, Eye, EyeOff, Pencil, Trash2 } from 'lucide-react'
import { useLoginPrompt } from '../auth/LoginPromptContext'
import { deletePost, postAccountId, toggleHiddenPost, toggleSavedPost } from '../../services/postStore'
import { deleteLivePost, postApiError, setLivePreference } from '../../services/postApi'

const actionClass = 'inline-flex min-h-9 items-center gap-1.5 rounded-lg px-2.5 text-sm font-medium hover:bg-surface-hover'

export default function PostActions({ post, user, account, onDelete, allowModeration, onChange }) {
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const requireLogin = useLoginPrompt()
  const saved = post.fromApi ? post.saved : account.saved.includes(post.id)
  const hidden = post.fromApi ? post.hidden : account.hidden.includes(post.id)
  const ownPost = Boolean(user && post.authorId === (post.fromApi ? user.id : postAccountId(user)))
  const VisibilityIcon = hidden ? Eye : EyeOff
  const removeAsModerator = !post.fromApi && allowModeration && !ownPost

  async function run(action, done = onChange) {
    setError('')
    setBusy(true)
    try {
      await action()
      done?.()
    } catch (err) {
      setError(postApiError(err))
    } finally {
      setBusy(false)
    }
  }

  function handleDelete() {
    if (!window.confirm(removeAsModerator ? 'Remove this post from the community?' : 'Delete this post?')) return
    run(() => post.fromApi ? deleteLivePost(post.id) : deletePost(user, post.id, removeAsModerator), onDelete ?? onChange)
  }

  function changePreference(kind, value, toggleLocal) {
    run(() => post.fromApi ? setLivePreference(post.id, kind, value) : toggleLocal(user, post.id))
  }

  if (!user) {
    if (!requireLogin) {
      return <Link className={actionClass} to="/login">Log in to save or hide</Link>
    }

    return (
      <div className="flex flex-wrap gap-1">
        <button type="button" className={actionClass} onClick={() => requireLogin('Log in or sign up to save this post.')}>
          <Bookmark size={16} />
          Save
        </button>
        <button type="button" className={actionClass} onClick={() => requireLogin('Log in or sign up to hide this post.')}>
          <EyeOff size={16} />
          Hide
        </button>
      </div>
    )
  }

  return (
    <div>
      <div className="flex flex-wrap gap-1">
        <button type="button" className={actionClass} disabled={busy} onClick={() => changePreference('saved', !saved, toggleSavedPost)}>
          <Bookmark size={16} fill={saved ? 'currentColor' : 'none'} />
          {saved ? 'Unsave' : 'Save'}
        </button>
        <button type="button" className={actionClass} disabled={busy} onClick={() => changePreference('hidden', !hidden, toggleHiddenPost)}>
          <VisibilityIcon size={16} />
          {hidden ? 'Unhide' : 'Hide'}
        </button>
        {ownPost && (
          <Link className={actionClass} to={`/post/${post.id}/edit`}>
            <Pencil size={16} /> Edit
          </Link>
        )}
        {(ownPost || removeAsModerator) && (
          <button type="button" className={actionClass} disabled={busy} onClick={handleDelete}>
            <Trash2 size={16} /> {removeAsModerator ? 'Remove post' : 'Delete'}
          </button>
        )}
      </div>
      {error && <p role="alert" className="mt-2 text-sm text-muted">{error}</p>}
    </div>
  )
}
