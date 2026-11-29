
import { useState } from 'react'
import { Reply } from 'lucide-react'
import {
  createComment,
  editComment,
  deleteComment,
} from '../../services/commentService'
import { setCommentVote } from '../../services/postStore'
import CommentForm from './CommentForm'
import styles from './CommentThread.module.css'

const UpIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
    <path d="M12 4L3 15h6v5h6v-5h6z" />
  </svg>
)

const DownIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
    <path d="M12 20l9-11h-6V4H9v5H3z" />
  </svg>
)

function timeAgo(dateString) {
  const diff = Date.now() - new Date(dateString).getTime()
  const mins = Math.floor(diff / 60000)

  if (mins < 1) return 'just now'
  if (mins < 60) return `${mins} min ago`

  const hrs = Math.floor(mins / 60)
  if (hrs < 24) return `${hrs} hr ago`

  const days = Math.floor(hrs / 24)
  if (days < 30) return `${days} day${days > 1 ? 's' : ''} ago`

  return new Date(dateString).toLocaleDateString()
}

export default function CommentThread({
  comment,
  currentUser,
  isModerator,
  allComments,
  postId,
}) {
  const [showReplyForm, setShowReplyForm] = useState(false)
  const [isEditing, setIsEditing] = useState(false)
  const [collapsed, setCollapsed] = useState(false)
  const [error, setError] = useState('')

  const isOwner =
  currentUser && `me-${currentUser.id}` === comment.author?._id
  const canDelete = isOwner || isModerator
  const canEdit = isOwner

  const children = allComments.filter(
    (c) => c.parentCommentId === comment._id
  )

  const userVote = comment.userVote ?? 0
  const score = comment.score ?? 0

  function handleVote(value) {
    if (!currentUser) return

    const newVote = userVote === value ? 0 : value

    try {
      setCommentVote(currentUser, postId, comment._id, newVote)
    } catch (error) {
      setError(error.message)
    }
  }

  async function handleReply(content) {
    try {
      await createComment(postId, content, comment._id)
      setShowReplyForm(false)
      setError('')
    } catch (error) {
      setError(error.message)
    }
  }

  async function handleEdit(content) {
    try {
      await editComment(postId, comment._id, content)
      setIsEditing(false)
      setError('')
    } catch (error) {
      setError(error.message)
    }
  }

  async function handleDelete() {
    if (!window.confirm('Delete this comment?')) return

    try {
      await deleteComment(postId, comment._id)
    } catch (error) {
      setError(error.message)
    }
  }

  if (comment.isDeleted) {
    return (
      <div className={styles.comment}>
        <p className={styles.deletedText}>[deleted]</p>

        {children.length > 0 && (
          <div className={styles.children}>
            {children.map((child) => (
              <CommentThread
                key={child._id}
                comment={child}
                currentUser={currentUser}
                isModerator={isModerator}
                allComments={allComments}
                postId={postId}
              />
            ))}
          </div>
        )}
      </div>
    )
  }

  const initials = (comment.author?.username?.[0] || '?').toUpperCase()

  return (
    <div className={styles.comment}>
      <div className={styles.commentHeader}>
        <div className={styles.avatar}>{initials}</div>

        <span className={styles.author}>
          u/{comment.author?.username || '[deleted]'}
        </span>

        {isModerator && comment.author?._id === currentUser?._id && (
          <span className={styles.modBadge}>MOD</span>
        )}

        <span className={styles.meta}>• {timeAgo(comment.createdAt)}</span>

        {comment.edited && (
          <span className={styles.editedTag}>(edited)</span>
        )}
      </div>

      {isEditing ? (
        <CommentForm
          initialValue={comment.content}
          onSubmit={handleEdit}
          onCancel={() => setIsEditing(false)}
          submitLabel="Save"
          placeholder="Edit your comment…"
        />
      ) : (
        <p className={styles.body}>{comment.content}</p>
      )}

      {!isEditing && (
        <div className={styles.actions}>
          {/* Comment voting */}
          <div className={styles.votePill}>
            <button
              type="button"
              className={`${styles.voteBtn} ${
                userVote === 1 ? styles.upvoted : ''
              }`}
              onClick={() => handleVote(1)}
              disabled={!currentUser}
              aria-label="Upvote comment"
              aria-pressed={userVote === 1}
              title="Upvote"
            >
              <UpIcon />
            </button>

            <span className={styles.voteScore}>{score}</span>

            <button
              type="button"
              className={`${styles.voteBtn} ${
                userVote === -1 ? styles.downvoted : ''
              }`}
              onClick={() => handleVote(-1)}
              disabled={!currentUser}
              aria-label="Downvote comment"
              aria-pressed={userVote === -1}
              title="Downvote"
            >
              <DownIcon />
            </button>
          </div>

          {/* Reply */}
          {currentUser && (
            <button
              type="button"
              className={styles.replyBtn}
              onClick={() => setShowReplyForm((v) => !v)}
            >
              <Reply size={15} strokeWidth={2.5} />
              <span>Reply</span>
            </button>
          )}

          {canEdit && (
            <button
              type="button"
              className={styles.actionBtn}
              onClick={() => setIsEditing(true)}
            >
              ✏️ Edit
            </button>
          )}

          {canDelete && (
            <button
              type="button"
              className={`${styles.actionBtn} ${styles.danger}`}
              onClick={handleDelete}
            >
              🗑️ {isModerator && !isOwner ? 'Remove' : 'Delete'}
            </button>
          )}

          {children.length > 0 && (
            <button
              type="button"
              className={styles.collapseToggle}
              onClick={() => setCollapsed((v) => !v)}
            >
              {collapsed
                ? `▶ ${children.length} repl${children.length > 1 ? 'ies' : 'y'}`
                : '▼ Collapse'}
            </button>
          )}
        </div>
      )}

      {error && <p className={styles.error} role="alert">{error}</p>}

      {showReplyForm && (
        <CommentForm
          onSubmit={handleReply}
          onCancel={() => setShowReplyForm(false)}
          placeholder={`Reply to u/${comment.author?.username}…`}
          submitLabel="Reply"
        />
      )}

      {!collapsed && children.length > 0 && (
        <div className={styles.children}>
          {children.map((child) => (
            <CommentThread
              key={child._id}
              comment={child}
              currentUser={currentUser}
              isModerator={isModerator}
              allComments={allComments}
              postId={postId}
            />
          ))}
        </div>
      )}
    </div>
  )
}
