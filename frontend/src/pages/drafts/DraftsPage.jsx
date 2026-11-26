
import { useState } from 'react';
import { mockDrafts } from '../../data/mockDrafts';
import './DraftsPage.css';

function DraftsPage() {
  const currentUserId = 'user1';

  // Get only the current user's drafts
  const [drafts, setDrafts] = useState(
    mockDrafts.filter((draft) => draft.authorId === currentUserId)
  );

  const [selectedDraft, setSelectedDraft] = useState(null);

  const handleResume = (draft) => {
    setSelectedDraft(draft);
  };

  // Delete a draft
  const handleDelete = (draftId) => {
    setDrafts(drafts.filter((draft) => draft.id !== draftId));
  };

  if (selectedDraft) {
    return (
      <div className="drafts-page">
        <h1>Edit Draft</h1>

        <form
          className="draft-editor"
          onSubmit={(e) => {
            e.preventDefault();

            setDrafts((previousDrafts) =>
              previousDrafts.map((draft) =>
                draft.id === selectedDraft.id
                  ? {
                      ...selectedDraft,
                      updatedAt: new Date().toISOString().slice(0, 10),
                    }
                  : draft
              )
            );

            setSelectedDraft(null);
          }}
        >
          <label>Post Title</label>
          <input
            type="text"
            value={selectedDraft.title}
            onChange={(e) =>
              setSelectedDraft({
                ...selectedDraft,
                title: e.target.value,
              })
            }
          />

          <label>Community</label>
          <input
            type="text"
            value={selectedDraft.community}
            onChange={(e) =>
              setSelectedDraft({
                ...selectedDraft,
                community: e.target.value,
              })
            }
            placeholder="Enter community"
          />

          <label>Post Content</label>
          <textarea
            value={selectedDraft.content}
            onChange={(e) =>
              setSelectedDraft({
                ...selectedDraft,
                content: e.target.value,
              })
            }
            rows="8"
          />

          <div className="draft-actions">
            <button type="submit" className="resume-button">
              Save Changes
            </button>

            <button
              type="button"
              className="delete-button"
              onClick={() => setSelectedDraft(null)}
            >
              Back to Drafts
            </button>
          </div>
        </form>
      </div>
    );
  }

  return (
    <div className="drafts-page">
      <div className="drafts-header">
        <h1>My Drafts</h1>
        <p>Your saved posts that haven't been published yet.</p>
      </div>

      <div className="drafts-list">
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