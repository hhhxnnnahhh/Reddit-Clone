
import { useState } from 'react'
import { Reply } from 'lucide-react'
import {
  createComment,
  editComment,
  deleteComment,
  voteOnComment,
} from '../../services/commentService'
import { useLoginPrompt } from '../auth/LoginPromptContext'
import CommentForm from './CommentForm'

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
  isLocked = false,
  allComments,
  postId,
  onCommentsChanged,
}) {
  const [showReplyForm, setShowReplyForm] = useState(false)
  const [isEditing, setIsEditing] = useState(false)
  const [collapsed, setCollapsed] = useState(false)
  const [error, setError] = useState('')
  const requireLogin = useLoginPrompt()

  const currentUserId = currentUser?._id || currentUser?.id
  const commentAuthorId = comment.authorId?._id || comment.authorId

  const isOwner =
    currentUserId && commentAuthorId?.toString() === currentUserId.toString()
  const canDelete = isOwner
  const canEdit = isOwner

  const children = allComments.filter(
    (c) => c.parentCommentId === comment._id
  )

  const userVote = comment.userVote ?? 0
  const score = comment.score ?? 0

  async function handleVote(value) {
    if (!currentUser) {
      requireLogin?.('Log in or sign up to vote.')
      return
    }

    const newVote = userVote === value ? 0 : value

    try {
      await voteOnComment(comment._id, newVote)
      await onCommentsChanged?.()
      setError('')
    } catch (error) {
      setError(error.message)
    }
  }

  async function handleReply(content) {
    try {
      await createComment(postId, content, comment._id)
      setShowReplyForm(false)
      setError('')
      await onCommentsChanged?.()
    } catch (error) {
      setError(error.message)
    }
  }

  async function handleEdit(content) {
    try {
      await editComment(comment._id, content)
      setIsEditing(false)
      setError('')
      await onCommentsChanged?.()
    } catch (error) {
      setError(error.message)
    }
  }

  async function handleDelete() {
    if (!window.confirm('Delete this comment?')) return

    try {
      await deleteComment(comment._id)
      setError('')
      await onCommentsChanged?.()
    } catch (error) {
      setError(error.message)
    }
  }

  const childrenContainer =
    'ml-[13px] flex flex-col gap-4 border-l-2 border-border pl-4 transition-colors hover:border-primary'

  if (comment.isDeleted || comment.isRemoved) {
    return (
      <div className="flex flex-col gap-2 text-text">
        <p className="text-sm italic text-muted">
          {comment.isRemoved ? '[removed by moderator]' : '[deleted]'}
        </p>

        {children.length > 0 && (
          <div className={childrenContainer}>
            {children.map((child) => (
              <CommentThread
                key={child._id}
                comment={child}
                currentUser={currentUser}
                isModerator={isModerator}
                allComments={allComments}
                postId={postId}
                onCommentsChanged={onCommentsChanged}
              />
            ))}
          </div>
        )}
      </div>
    )
  }

  const initials = (comment.authorId?.username?.[0] || '?').toUpperCase()

  return (
    <div className="flex flex-col gap-[7px] text-text">
      {/* Comment header */}
      <div className="flex flex-wrap items-center gap-2">
        <div className="flex h-[26px] w-[26px] shrink-0 items-center justify-center rounded-full bg-surface-hover text-xs font-semibold text-muted">
          {initials}
        </div>

        <span className="text-[13px] font-semibold text-text">
          u/{comment.authorId?.username || '[deleted]'}
        </span>

        {isModerator && isOwner && (
          <span className="rounded-md bg-primary/10 px-1.5 py-0.5 text-[10px] font-bold text-primary">
            MOD
          </span>
        )}

        <span className="text-xs text-muted">
          • {timeAgo(comment.createdAt)}
        </span>
      </div>

      {/* Comment body or edit form */}
      {isEditing ? (
        <CommentForm
          initialValue={comment.content}
          onSubmit={handleEdit}
          onCancel={() => setIsEditing(false)}
          submitLabel="Save"
          placeholder="Edit your comment…"
        />
      ) : (
        <p className="break-words whitespace-pre-wrap text-sm leading-relaxed text-text">
          {comment.content}
        </p>
      )}

      {/* Comment actions */}
      {!isEditing && (
        <div className="flex flex-wrap items-center gap-2.5">
          {/* Voting */}
          <div className="inline-flex h-[30px] items-center gap-[3px] rounded-full bg-surface-hover px-[5px]">
            <button
              type="button"
              className={`flex h-6 w-6 items-center justify-center rounded-full transition-colors hover:bg-border ${userVote === 1
                ? 'text-upvote'
                : 'text-muted hover:text-upvote'
                } disabled:cursor-not-allowed disabled:opacity-50`}
              onClick={() => handleVote(1)}
              disabled={!currentUser && !requireLogin}
              aria-label="Upvote comment"
              aria-pressed={userVote === 1}
              title="Upvote"
            >
              <UpIcon />
            </button>

            <span className="min-w-4 text-center text-xs font-bold text-text">
              {score}
            </span>

            <button
              type="button"
              className={`flex h-6 w-6 items-center justify-center rounded-full transition-colors hover:bg-border ${userVote === -1
                ? 'text-downvote'
                : 'text-muted hover:text-downvote'
                } disabled:cursor-not-allowed disabled:opacity-50`}
              onClick={() => handleVote(-1)}
              disabled={!currentUser && !requireLogin}
              aria-label="Downvote comment"
              aria-pressed={userVote === -1}
              title="Downvote"
            >
              <DownIcon />
            </button>
          </div>

          {/* Reply */}
          {(!isLocked || isModerator) && (currentUser || requireLogin) && (
            <button
              type="button"
              className="inline-flex min-h-[30px] items-center justify-center gap-1.5 rounded-full bg-surface-hover px-3 text-xs font-bold text-muted transition-colors hover:bg-border hover:text-primary"
              onClick={() => currentUser ? setShowReplyForm((v) => !v) : requireLogin('Log in or sign up to reply.')}
            >
              <Reply size={15} strokeWidth={2.5} />
              <span>Reply</span>
            </button>
          )}

          {/* Edit */}
          {canEdit && (
            <button
              type="button"
              className="flex items-center gap-1 py-1 text-xs font-bold text-muted transition-colors hover:text-primary"
              onClick={() => setIsEditing(true)}
            >
              ✏️ Edit
            </button>
          )}

          {/* Delete / Remove */}
          {canDelete && (
            <button
              type="button"
              className="flex items-center gap-1 py-1 text-xs font-bold text-muted transition-colors hover:text-red-500"
              onClick={handleDelete}
            >
              🗑️ {isModerator && !isOwner ? 'Remove' : 'Delete'}
            </button>
          )}

          {/* Collapse replies */}
          {children.length > 0 && (
            <button
              type="button"
              className="py-1 text-xs font-semibold text-muted transition-colors hover:text-primary"
              onClick={() => setCollapsed((v) => !v)}
            >
              {collapsed
                ? `▶ ${children.length} repl${children.length > 1 ? 'ies' : 'y'}`
                : '▼ Collapse'}
            </button>
          )}
        </div>
      )}

      {/* Error message */}
      {error && (
        <p className="text-xs text-red-500" role="alert">
          {error}
        </p>
      )}

      {/* Reply form */}
      {showReplyForm && (
        <CommentForm
          onSubmit={handleReply}
          onCancel={() => setShowReplyForm(false)}
          placeholder={`Reply to u/${comment.authorId?.username}…`}
          submitLabel="Reply"
        />
      )}

      {/* Nested replies */}
      {!collapsed && children.length > 0 && (
        <div className={childrenContainer}>
          {children.map((child) => (
            <CommentThread
              key={child._id}
              comment={child}
              currentUser={currentUser}
              isModerator={isModerator}
              isLocked={isLocked}
              allComments={allComments}
              postId={postId}
              onCommentsChanged={onCommentsChanged}
            />
          ))}
        </div>
      )}
    </div>
  )
}
