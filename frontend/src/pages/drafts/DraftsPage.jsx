import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  getDrafts,
  deleteDraft,
} from '../../services/draftsApi';
import './DraftsPage.css';

function DraftsPage() {
  const [drafts, setDrafts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [deleteError, setDeleteError] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    async function loadDrafts() {
    try {
      const data = await getDrafts();
      setDrafts(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  loadDrafts();
}, []);

  const handleResume = (draft) => {
    navigate(`/submit?draft=${encodeURIComponent(draft.id)}`);
  };

  // Delete a draft from the backend
  const handleDelete = async (draftId) => {
    try {
      setDeleteError('');

      await deleteDraft(draftId);
      setDrafts((previousDrafts) =>
        previousDrafts.filter((draft) => draft.id !== draftId)
    );
    } catch (err) {
      setDeleteError(err.message);
    }
  };
  if (loading) {
  return <div className="drafts-page">Loading drafts...</div>;
  }

  if (error) {
  return <div className="drafts-page">Error: {error}</div>;
  }
  

  return (
    <div className="drafts-page">
      <div className="drafts-header">
        <h1>My Drafts</h1>
        <p>Your saved posts that haven't been published yet.</p>
      </div>

      <div className="drafts-list">
        {deleteError && (
          <p className="error-message">{deleteError}</p>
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
                <p className="draft-date">Last edited: {draft.updatedAt}</p>
              </div>

              <div className="draft-actions">
                <button
                  className="resume-button"
                  onClick={() => handleResume(draft)}
                >
                  Resume
                </button>

                <button
                  className="delete-button"
                  onClick={() => handleDelete(draft.id)}
                >
                  Delete
                </button>
              </div>
            </div>
          ))
        ) : (
          <p className="empty-drafts">You don't have any saved drafts.</p>
        )}
      </div>
    </div>
  );
}

export default DraftsPage;