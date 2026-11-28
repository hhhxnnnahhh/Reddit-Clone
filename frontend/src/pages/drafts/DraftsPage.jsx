import { useState } from 'react'
import { Link } from 'react-router-dom'
import { usePosts } from '../../features/posts/usePosts'
import { deletePostDraft } from '../../services/postStore'
import './DraftsPage.css'

export default function DraftsPage() {
  const { user, account } = usePosts()
  const [error, setError] = useState('')

  function handleDelete(draftId) {
    setError('')
    try {
      deletePostDraft(user, draftId)
    } catch (err) {
      setError(err.message)
    }
  }

  return (
    <div className="drafts-page">
      <div className="drafts-header">
        <h1>My Drafts</h1>
        <p>Your saved posts that haven’t been published yet.</p>
      </div>
      {error && <p role="alert">{error}</p>}
      <div className="drafts-list">
        {account.drafts.map((draft) => (
          <div className="draft-card" key={draft.id}>
            <div className="draft-info">
              <h2>{draft.title || 'Untitled Draft'}</h2>
              <p className="draft-community">{draft.community || 'No community selected'}</p>
              <p className="draft-content">{draft.content}</p>
              <p className="draft-date">Last edited {draft.updatedAt}</p>
            </div>
            <div className="draft-actions">
              <Link className="resume-button" to={`/submit?draft=${encodeURIComponent(draft.id)}`}>Resume</Link>
              <button type="button" className="delete-button" onClick={() => handleDelete(draft.id)}>Delete</button>
            </div>
          </div>
        ))}
        {!account.drafts.length && <p className="empty-drafts">You don’t have any saved drafts.</p>}
      </div>
    </div>
  )
}
