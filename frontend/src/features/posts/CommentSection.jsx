
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { getCommentsByPost, createComment } from '../../services/commentService'
import { usePosts } from './usePosts'
import CommentForm from './CommentForm'
import CommentThread from './CommentThread'

export default function CommentSection({ postId, communityName = '', isModerator, isLocked = false }) {
  const { user } = usePosts()
  const [comments, setComments] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  async function loadComments() {
    try {
      setError('')
      const data = await getCommentsByPost(postId)
      setComments(data)
    } catch (err) {
      setError(err.message || 'Failed to load comments')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    setLoading(true)
    loadComments()
  }, [postId])

  async function handleCreateComment(content) {
    try {
      await createComment(postId, content)
      await loadComments()
    } catch (err) {
      setError(err.message || 'Failed to create comment')
      throw err
    }
  }

  const topLevelComments = comments.filter(
    (comment) => !comment.parentCommentId
  )

  const commentCount = comments.filter(
    (comment) => !comment.isDeleted && !comment.isRemoved
  ).length

  return (
    <section
      className="mt-5 flex flex-col gap-5 text-text"
      aria-label="Comments"
    >
      <h3 className="mb-1 text-base font-bold text-text">
        {commentCount} Comment{commentCount !== 1 ? 's' : ''}
      </h3>

      {isLocked && !isModerator ? (
        <p role="status" className="rounded-lg border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-sm font-medium text-amber-700 dark:text-amber-400">
          Comments are locked by the moderators of this community.
        </p>
      ) : user ? (
        <>
          {isLocked && isModerator && (
            <p role="status" className="rounded-lg border border-amber-500/40 bg-amber-500/10 px-4 py-2 text-xs font-medium text-amber-700 dark:text-amber-400">
              Comments are locked for regular members. As a moderator, you can still reply.
            </p>
          )}
          <CommentForm
            onSubmit={handleCreateComment}
            placeholder="What are your thoughts?"
            submitLabel="Comment"
          />
        </>
      ) : (
        <p className="py-8 text-center text-sm text-muted">
          <Link to="/login" className="text-link hover:underline">
            Log in
          </Link>{' '}
          or{' '}
          <Link to="/register" className="text-link hover:underline">
            sign up
          </Link>{' '}
          to comment.
        </p>
      )}

      <hr className="border-0 border-t border-border" />

      {error && (
        <p className="text-sm text-red-500">{error}</p>
      )}

      {loading ? (
        <p className="py-8 text-center text-sm text-muted">
          Loading comments...
        </p>
      ) : topLevelComments.length === 0 ? (
        <p className="py-8 text-center text-sm text-muted">
          No comments yet. Be the first to share your thoughts!
        </p>
      ) : (
        <div
          className="flex flex-col gap-5 rounded-lg border border-border bg-surface p-4"
          role="list"
        >
          {topLevelComments.map((comment) => (
            <CommentThread
              key={comment._id}
              comment={comment}
              currentUser={user}
              isModerator={isModerator}
              communityName={communityName}
              isLocked={isLocked}
              allComments={comments}
              postId={postId}
              onCommentsChanged={loadComments}
            />
          ))}
        </div>
      )}
    </section>
  )
}
