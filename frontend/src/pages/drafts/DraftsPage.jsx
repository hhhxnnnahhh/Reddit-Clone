
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { getDrafts, deleteDraft } from '../../services/draftsApi'
import './DraftsPage.css'

export default function DraftsPage() {
  const [drafts, setDrafts] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [deleteError, setDeleteError] = useState('')

  useEffect(() => {
    let active = true

    async function loadDrafts() {
      try {
        const data = await getDrafts()
        if (active) setDrafts(data)
      } catch (err) {
        if (active) setError(err.message || 'Could not load drafts.')
      } finally {
        if (active) setLoading(false)
      }
    }

    loadDrafts()

    return () => {
      active = false
    }
  }, [])

  async function handleDelete(draftId) {
    try {
      setDeleteError('')
      await deleteDraft(draftId)

      setDrafts((previousDrafts) =>
        previousDrafts.filter((draft) => draft.id !== draftId)
      )
    } catch (err) {
      setDeleteError(err.message || 'Could not delete draft.')
    }
  }

  if (loading) {
    return <div className="drafts-page">Loading drafts...</div>
  }

  if (error) {
    return <div className="drafts-page">Error: {error}</div>
  }

  return (
    <div className="drafts-page">
      <div className="drafts-header">
        <h1>My Drafts</h1>
        <p>Your saved posts that haven't been published yet.</p>
      </div>

      <div className="drafts-list">
        {deleteError && (
          <p className="error-message" role="alert">
            {deleteError}
          </p>
        )}

        {drafts.length > 0 ? (
          drafts.map((draft) => (
            <div className="draft-card" key={draft.id}>
              <div className="draft-info">
                <h2>{draft.title || 'Untitled Draft'}</h2>
                <p className="draft-community">
                  {draft.community || 'No community selected'}
                </p>
                <p className="draft-content">{draft.content}</p>
                <p className="draft-date">
                  Last edited: {draft.updatedAt}
                </p>
              </div>

              <div className="draft-actions">
                <Link
                  className="resume-button"
                  to={`/submit?draft=${encodeURIComponent(draft.id)}`}
                >
                  Resume
                </Link>

                <button
                  type="button"
                  className="delete-button"
                  onClick={() => handleDelete(draft.id)}
                >
                  Delete
                </button>
              </div>
            </div>
          ))
        ) : (
          <p className="empty-drafts">
            You don't have any saved drafts.
          </p>
        )}
      </div>
    </div>
  )
}
