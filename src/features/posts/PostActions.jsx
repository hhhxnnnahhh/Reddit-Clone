import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Bookmark, Eye, EyeOff, Pencil, Trash2 } from 'lucide-react'
import { useLoginPrompt } from '../auth/LoginPromptContext'
import { deletePost, postAccountId, toggleHiddenPost, toggleSavedPost } from '../../services/postStore'

const actionClass = 'inline-flex min-h-9 items-center gap-1.5 rounded-lg px-2.5 text-sm font-medium hover:bg-surface-hover'

export default function PostActions({ post, user, account, onDelete, allowModeration }) {
  const [error, setError] = useState('')
  const requireLogin = useLoginPrompt()
  const saved = account.saved.includes(post.id)
  const hidden = account.hidden.includes(post.id)
  const ownPost = post.authorId === postAccountId(user)
  const VisibilityIcon = hidden ? Eye : EyeOff
  const removeAsModerator = allowModeration && !ownPost

  function run(action) {
    setError('')
    try {
      action(user, post.id)
    } catch (err) {
      setError(err.message)
    }
  }

  function handleDelete() {
    if (!window.confirm(removeAsModerator ? 'Remove this post from the community?' : 'Delete this post?')) return
    run((currentUser, postId) => {
      deletePost(currentUser, postId, removeAsModerator)
      onDelete?.()
    })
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
        <button type="button" className={actionClass} onClick={() => run(toggleSavedPost)}>
          <Bookmark size={16} fill={saved ? 'currentColor' : 'none'} />
          {saved ? 'Unsave' : 'Save'}
        </button>
        <button type="button" className={actionClass} onClick={() => run(toggleHiddenPost)}>
          <VisibilityIcon size={16} />
          {hidden ? 'Unhide' : 'Hide'}
        </button>
        {ownPost && (
          <Link className={actionClass} to={`/post/${post.id}/edit`}>
            <Pencil size={16} /> Edit
          </Link>
        )}
        {(ownPost || allowModeration) && (
          <button type="button" className={actionClass} onClick={handleDelete}>
            <Trash2 size={16} /> {removeAsModerator ? 'Remove post' : 'Delete'}
          </button>
        )}
      </div>
      {error && <p role="alert" className="mt-2 text-sm text-muted">{error}</p>}
    </div>
  )
}
