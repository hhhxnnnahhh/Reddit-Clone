
import { MessageCircle } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import PostActions from './PostActions'
import PostExtras from './PostExtras'
import { useLoginPrompt } from '../auth/LoginPromptContext'
import { communityPath, setPostVote } from '../../services/postStore'
import { postApiError, voteOnLivePost } from '../../services/postApi'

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
  postFlairs = [],
  onChange,
  compact = false,
  onFlair,
}) {
  const [voting, setVoting] = useState(false)
  const [voteError, setVoteError] = useState('')
  const postUrl = `/post/${post.id}`
  const userVote = post.userVote ?? 0
  const requireLogin = useLoginPrompt()

  async function handleVote(value) {
    if (!user) {
      requireLogin?.('Log in or sign up to vote.')
      return
    }

    const newVote = userVote === value ? 0 : value

    setVoting(true)
    setVoteError('')
    try {
      if (post.fromApi) {
        await voteOnLivePost(post.id, newVote)
        onChange?.()
      } else {
        setPostVote(user, post.id, newVote)
      }
    } catch (error) {
      setVoteError(postApiError(error))
    } finally {
      setVoting(false)
    }
  }

  return (
    <article className={`min-w-0 rounded-xl border border-border bg-surface ${compact ? 'px-4 py-2' : 'p-4 sm:p-5'}`}>
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted">
        {post.community && <Link
          to={communityPath(post.community.slice(2))}
          className="rounded-md bg-surface-hover px-2 py-1 font-semibold text-text hover:underline"
        >
          {post.community}
        </Link>}

        {post.authorName && (
          <span className="inline-flex items-center gap-1">
            u/{post.authorName}
            {post.isDistinguished && (
              <span className="rounded bg-green-600/15 px-1.5 py-0.5 text-[10px] font-bold text-green-700 dark:text-green-400">
                MOD
              </span>
            )}
          </span>
        )}

        {post.createdAt && <time dateTime={post.createdAt}>
          {new Date(post.createdAt).toLocaleDateString()}
        </time>}

        {post.edited && <span className="rounded bg-surface-hover px-1.5 py-0.5 font-semibold">Edited</span>}
        {post.status === 'pending' && (
          <span className="rounded bg-amber-500/15 px-1.5 py-0.5 font-semibold text-amber-600">
            Pending Moderator Approval
          </span>
        )}
        {post.status === 'spam' && <span className="rounded bg-red-500/15 px-1.5 py-0.5 font-semibold text-red-500">Spam</span>}
        {(post.status === 'removed' || (post.isRemoved && post.status !== 'spam')) && (
          <span className="rounded bg-red-500/15 px-1.5 py-0.5 font-semibold text-red-500">Removed</span>
        )}
        {allowModeration && post.status === 'approved' && (
          <span className="rounded bg-green-500/15 px-1.5 py-0.5 font-semibold text-green-600">Approved</span>
        )}
        {allowModeration && post.reportCount > 0 && (
          <span className="rounded bg-amber-500/15 px-1.5 py-0.5 font-semibold text-amber-600">
            {post.reportCount} Report{post.reportCount > 1 ? 's' : ''}
          </span>
        )}
        {post.isPinned && <span className="rounded bg-green-500/15 px-1.5 py-0.5 font-semibold text-green-600">Pinned</span>}
        {post.isLocked && <span className="rounded bg-amber-500/15 px-1.5 py-0.5 font-semibold text-amber-600">Locked</span>}
        {post.isNsfw && <span className="rounded bg-red-500/15 px-1.5 py-0.5 font-semibold text-red-500">NSFW</span>}
        {post.isSpoiler && <span className="rounded bg-surface-hover px-1.5 py-0.5 font-semibold">Spoiler</span>}
        {post.flair && (onFlair
          ? <button type="button" onClick={() => onFlair(post.flair)} className="rounded bg-primary/15 px-1.5 py-0.5 font-semibold text-primary hover:underline">{post.flair}</button>
          : <span className="rounded bg-primary/15 px-1.5 py-0.5 font-semibold text-primary">{post.flair}</span>)}
      </div>

      <h2 className="mt-3 text-lg font-semibold wrap-break-word">
        <Link to={postUrl} className="hover:underline">
          {post.title}
        </Link>
      </h2>

      {!compact && post.content && (
        <p className="mt-1 line-clamp-3 text-sm leading-6 wrap-break-word text-muted">
          {post.content}
        </p>
      )}
      <PostExtras post={post} compact={compact} />

      <div className="mt-4 flex flex-wrap items-center gap-2">
        {/* Voting */}
        <div className="inline-flex items-center gap-1 rounded-full bg-surface-hover px-2 py-1">
          <button
            type="button"
            onClick={() => handleVote(1)}
            disabled={voting || (!user && !requireLogin)}
            title="Upvote"
            aria-label="Upvote"
            aria-pressed={userVote === 1}
            className={`rounded-full p-1 transition-colors ${userVote === 1
                ? 'text-upvote'
                : 'text-muted hover:text-upvote'
              }`}
          >
            <UpIcon />
          </button>

          <span className="min-w-[18px] text-center text-sm font-semibold text-text">
            {post.upvotes - (post.downvotes ?? 0)}
          </span>

          <button
            type="button"
            onClick={() => handleVote(-1)}
            disabled={voting || (!user && !requireLogin)}
            title="Downvote"
            aria-label="Downvote"
            aria-pressed={userVote === -1}
            className={`rounded-full p-1 transition-colors ${userVote === -1
                ? 'text-downvote'
                : 'text-muted hover:text-downvote'
              }`}
          >
            <DownIcon />
          </button>
        </div>

        {/* Comments */}
        <Link
          to={postUrl}
          className="group inline-flex items-center gap-1.5 rounded-full bg-surface-hover px-3 py-1.5 text-sm font-semibold text-muted transition-colors hover:bg-border"
        >
          <MessageCircle
            size={16}
            className="transition-colors duration-150 group-hover:text-primary"
          />

          {post.commentsCount}

          <span className="sr-only">comments</span>
        </Link>

        <PostActions
          post={post}
          user={user}
          account={account}
          allowModeration={allowModeration}
          postFlairs={postFlairs}
          onChange={onChange}
        />
      </div>
      {voteError && <p role="alert" className="mt-2 text-sm text-muted">{voteError}</p>}
    </article>
  )
}
