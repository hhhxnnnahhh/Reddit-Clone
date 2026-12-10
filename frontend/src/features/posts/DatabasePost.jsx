import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import api from '../../shared/api'
import { communityPath } from '../../services/postStore'

export default function DatabasePost({ postId, user }) {
  const [post, setPost] = useState(null)
  const [error, setError] = useState('')
  const userId = user?.id

  useEffect(() => {
    const controller = new AbortController()
    api.get(`/posts/${encodeURIComponent(postId)}`, { signal: controller.signal })
      .then(({ data }) => {
        if (controller.signal.aborted) return
        setPost(data)
        if (userId) api.post('/me/history', { postId }).catch(console.error)
      })
      .catch((err) => {
        if (!controller.signal.aborted) setError(err.response?.data?.message || 'Could not load this post.')
      })
    return () => controller.abort()
  }, [postId, userId])

  if (error) return <p role="alert">{error}</p>
  if (!post) return <p role="status">Loading post...</p>

  return (
    <article className="space-y-3 rounded-xl border border-border bg-surface p-4">
      <Link className="text-link hover:underline" to={communityPath(post.communityName)}>r/{post.communityName}</Link>
      <h1 className="text-2xl font-bold">{post.title}</h1>
      {post.authorId?.username && <p className="text-sm text-muted">u/{post.authorId.username}</p>}
      <p className="wrap-break-word whitespace-pre-wrap">{post.content}</p>
    </article>
  )
}
