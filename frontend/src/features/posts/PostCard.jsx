
import { MessageCircle } from 'lucide-react'
import { Link } from 'react-router-dom'
import PostActions from './PostActions'
import { communityPath, setPostVote } from '../../services/postStore'

// Upvote icon
const UpIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
    <path d="M12 4L3 15h6v5h6v-5h6z" />
  </svg>
)

// Downvote icon
const DownIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
    <path d="M12 20l9-11h-6V4H9v5H3z" />
  </svg>
)

export default function PostCard({
  post,
  user,
  account,
  allowModeration,
}) {
  const postUrl = `/post/${post.id}`
  const userVote = post.userVote ?? 0

  function handleVote(value) {
    if (!user) return

    const newVote = userVote === value ? 0 : value

    try {
      setPostVote(user, post.id, newVote)
    } catch (error) {
      console.error('Vote failed:', error.message)
    }
  }

  return (
    <article className="min-w-0 rounded-xl border border-border bg-surface p-4 sm:p-5">
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted">
        <Link
          to={communityPath(post.community.slice(2))}
          className="rounded-md bg-surface-hover px-2 py-1 font-semibold text-text hover:underline"
        >
          {post.community}
        </Link>

        {post.authorName && <span>u/{post.authorName}</span>}

        <time dateTime={post.createdAt}>
          {new Date(post.createdAt).toLocaleDateString()}
        </time>

        {post.edited && <span>Edited</span>}
      </div>

      <h2 className="mt-3 text-lg font-semibold wrap-break-word">
        <Link to={postUrl} className="hover:underline">
          {post.title}
        </Link>
      </h2>

      {post.content && (
        <p className="mt-1 line-clamp-3 text-sm leading-6 wrap-break-word text-muted">
          {post.content}
        </p>
      )}

      <div className="mt-4 flex flex-wrap items-center gap-2">
        {/* Voting */}
        <div className="inline-flex items-center gap-1 rounded-full bg-[#f1f3f5] px-2 py-1">
          <button
            type="button"
            onClick={() => handleVote(1)}
            disabled={!user}
            title="Upvote"
            aria-label="Upvote"
            aria-pressed={userVote === 1}
            className={`rounded-full p-1 transition-colors ${
              userVote === 1
                ? 'text-[#ff4500]'
                : 'text-[#777777] hover:text-[#ff4500]'
            }`}
          >
            <UpIcon />
          </button>

          <span className="min-w-[18px] text-center text-sm font-semibold text-[#333333]">
            {post.upvotes}
          </span>

          <button
            type="button"
            onClick={() => handleVote(-1)}
            disabled={!user}
            title="Downvote"
            aria-label="Downvote"
            aria-pressed={userVote === -1}
            className={`rounded-full p-1 transition-colors ${
              userVote === -1
                ? 'text-[#a855f7]'
                : 'text-[#777777] hover:text-[#a855f7]'
            }`}
          >
            <DownIcon />
          </button>
        </div>

        {/* Comments */}
        <Link
          to={postUrl}
          className="group inline-flex items-center gap-1.5 rounded-full bg-[#f1f3f5] px-3 py-1.5 text-sm font-semibold text-[#576f76] transition-colors hover:bg-[#e5e7e8]"
        >
          <MessageCircle
            size={16}
            className="transition-colors duration-150 group-hover:text-[#ff4500]"
          />

          {post.commentsCount}

          <span className="sr-only">comments</span>
        </Link>

        <PostActions
          post={post}
          user={user}
          account={account}
          allowModeration={allowModeration}
        />
      </div>
    </article>
  )
}
