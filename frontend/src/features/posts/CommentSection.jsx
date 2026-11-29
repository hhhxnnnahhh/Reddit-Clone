
import { Link } from 'react-router-dom'
import { createComment } from '../../services/commentService'
import { usePosts } from './usePosts'
import CommentForm from './CommentForm'
import CommentThread from './CommentThread'

export default function CommentSection({
  postId,
  currentUser,
  isModerator,
}) {
  const { comments: allComments, user } = usePosts()

  const comments = allComments.filter(
    (comment) => comment.postId === postId
  )

  const topLevelComments = comments.filter(
    (comment) => !comment.parentCommentId
  )

  const commentCount = comments.filter(
    (comment) => !comment.isDeleted
  ).length

  return (
    <section
      className="mt-5 flex flex-col gap-5 text-text"
      aria-label="Comments"
    >
      <h3 className="mb-1 text-base font-bold text-text">
        {commentCount} Comment{commentCount !== 1 ? 's' : ''}
      </h3>

      {user ? (
        <CommentForm
          onSubmit={(content) => createComment(postId, content)}
          placeholder="What are your thoughts?"
          submitLabel="Comment"
        />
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

      {topLevelComments.length === 0 ? (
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
              allComments={comments}
              postId={postId}
            />
          ))}
        </div>
      )}
    </section>
  )
}
