
import { useState, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import PostActions from '../features/posts/PostActions'
import { usePosts } from '../features/posts/usePosts'
import { communityPath, recordPostView } from '../services/postStore'

// Temporary mock service for frontend testing
import { getPostById } from '../services/mockPostService'

// import { getPostById } from '../services/PostService'

import VoteButton from '../features/posts/VoteButton'
import CommentSection from '../features/posts/CommentSection'
import AISummary from '../features/posts/AISummary'

// Converts a timestamp into a readable relative time
function timeAgo(dateString) {
  const date = new Date(dateString)

  if (Number.isNaN(date.getTime())) {
    return ''
  }

  const diff = Date.now() - date.getTime()
  const mins = Math.floor(diff / 60000)

  if (mins < 1) return 'just now'
  if (mins < 60) return `${mins} min ago`

  const hrs = Math.floor(mins / 60)
  if (hrs < 24) return `${hrs} hr ago`

  const days = Math.floor(hrs / 24)
  return `${days} day${days !== 1 ? 's' : ''} ago`
}

export default function PostDetailPage({
  postId,
  currentUser = null,
  onBack,
}) {
  const navigate = useNavigate()
  const { user, account, posts } = usePosts()

  // Post data
  const [post, setPost] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  // Fetch post whenever postId changes
  useEffect(() => {
    if (!postId) {
      setPost(null)
      setError('No post was selected.')
      setLoading(false)
      return
    }

    let cancelled = false

    async function fetchPost() {
      setLoading(true)
      setError('')
      setPost(null)

      try {
        const data = await getPostById(postId)

        if (cancelled) return

        setPost(data)
      } catch (err) {
        if (!cancelled) {
          setError(err.message || 'Failed to load post.')
        }
      } finally {
        if (!cancelled) {
          setLoading(false)
        }
      }
    }

    fetchPost()

    return () => {
      cancelled = true
    }
  }, [postId])

  const viewedPostId = post?.id

  useEffect(() => {
    if (!user || !viewedPostId) return

    try {
      recordPostView(user, viewedPostId)
    } catch (error) {
      console.error('Could not record the post view:', error)
    }
  }, [user, viewedPostId])

  const isModerator =
    Boolean(currentUser) &&
    post?.community?.moderatorId === currentUser._id

  const activePost = posts.find(({ id }) => id === postId)

  // Handle navigation back
  function handleBack() {
    if (onBack) {
      onBack()
    } else {
      window.history.back()
    }
  }

  // Loading screen
  if (loading) {
    return (
      <div className="flex h-[60vh] items-center justify-center gap-2.5 text-sm text-muted">
        <div className="h-6 w-6 animate-spin rounded-full border-[3px] border-border border-t-primary" />
        Loading post…
      </div>
    )
  }

  // Error screen
  if (error || !post || !activePost) {
    return (
      <div className="mt-20 flex flex-col items-center gap-4 text-center">
        <p className="text-base text-red-500">
          ⚠️ {error || 'Post not found.'}
        </p>

        <button
          type="button"
          className="inline-flex items-center gap-1.5 text-sm text-muted transition-colors hover:text-primary"
          onClick={handleBack}
        >
          ← Go back
        </button>
      </div>
    )
  }

  return (
    <main className="mx-auto max-w-[740px] px-4 py-5 text-text">
      {/* Back button */}
      <button
        type="button"
        className="mb-3 inline-flex items-center gap-1.5 text-[13px] text-muted transition-colors hover:text-primary"
        onClick={handleBack}
      >
        ← Back
      </button>

      {/* Post details */}
      <article className="mb-4 rounded-lg border border-border bg-surface p-4 shadow-sm">
        {/* Post metadata */}
        <div className="mb-2.5 flex flex-wrap items-center gap-1.5 text-xs text-muted">
          {post.community && (
            <Link
              className="font-bold text-text transition-colors hover:text-primary hover:underline"
              to={communityPath(post.community.name)}
            >
              r/{post.community.name}
            </Link>
          )}

          <span>•</span>

          <span>Posted by u/{post.author?.username}</span>

          <span>•</span>

          <span>{timeAgo(post.createdAt)}</span>

          {post.edited && (
            <>
              <span>•</span>
              <span className="italic">edited</span>
            </>
          )}
        </div>

        {/* Title */}
        <h1 className="mb-3 text-xl font-bold leading-relaxed text-text">
          {post.title}
        </h1>

        {/* Post content */}
        {post.content && (
          <p className="mb-4 break-words whitespace-pre-wrap text-sm leading-relaxed text-text">
            {post.content}
          </p>
        )}

        {/* Voting and comment count */}
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <VoteButton
            key={post._id}
            postId={post._id}
            initialScore={post.score ?? 0}
            initialVote={post.userVote ?? 0}
            disabled={!user}
          />

          <button
            className="flex items-center gap-2 rounded-full bg-surface-hover px-3 py-1.5 text-xs font-bold text-muted transition-colors hover:bg-border hover:text-text"
            onClick={() =>
              document
                .querySelector('[aria-label="Comments"]')
                ?.scrollIntoView({ behavior: "smooth" })
            }
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="h-4 w-4"
              aria-hidden="true"
            >
              <path d="M21 11.5a8.4 8.4 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.4 8.4 0 0 1-3.8-.9L3 21l1.9-5.7a8.4 8.4 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.4 8.4 0 0 1 3.8-.9h.5a8.5 8.5 0 0 1 8 8v.5Z" />
            </svg>

            <span>{activePost.commentsCount} Comments</span>
          </button>

          <PostActions
            post={post}
            user={user}
            account={account}
            onDelete={() => navigate('/', { replace: true })}
          />
        </div>
      </article>

      {/* AI-generated post summary */}
      <AISummary postId={post._id} />

      {/* Comments and nested replies */}
      <CommentSection
        postId={post._id}
        currentUser={currentUser}
        isModerator={isModerator}
      />
    </main>
  )
}
