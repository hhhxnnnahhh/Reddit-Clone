import { ArrowUp, MessageCircle } from 'lucide-react'
import { Link } from 'react-router-dom'
import PostActions from './PostActions'
import { communityPath } from '../../services/postStore'

export default function PostCard({ post, user, account, allowModeration }) {
  const postUrl = `/post/${post.id}`

  return (
    <article className="min-w-0 rounded-xl border border-border bg-surface p-4 sm:p-5">
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted">
        <Link to={communityPath(post.community.slice(2))} className="rounded-md bg-surface-hover px-2 py-1 font-semibold text-text hover:underline">{post.community}</Link>
        {post.authorName && <span>u/{post.authorName}</span>}
        <time dateTime={post.createdAt}>{new Date(post.createdAt).toLocaleDateString()}</time>
        {post.edited && <span>Edited</span>}
      </div>
      <h2 className="mt-3 text-lg font-semibold wrap-break-word">
        <Link to={postUrl} className="hover:underline">{post.title}</Link>
      </h2>
      {post.content && <p className="mt-1 line-clamp-3 text-sm leading-6 wrap-break-word text-muted">{post.content}</p>}
      <div className="mt-4 flex flex-wrap items-start gap-x-3 gap-y-2">
        <div className="flex min-h-9 flex-wrap items-center gap-3 text-sm text-muted">
          <span className="inline-flex items-center gap-1.5" aria-label={`Score: ${post.upvotes}`}>
            <ArrowUp size={16} /> {post.upvotes}
          </span>
          <Link to={postUrl} className="inline-flex items-center gap-1.5 hover:underline">
            <MessageCircle size={16} /> {post.commentsCount}
            <span className="sr-only">comments</span>
          </Link>
        </div>
        <PostActions post={post} user={user} account={account} allowModeration={allowModeration} />
      </div>
    </article>
  )
}
