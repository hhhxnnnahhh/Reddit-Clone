import { useState } from 'react'
import { Link } from 'react-router-dom'
import { usePosts } from '../features/posts/usePosts'
import { readNotifications } from '../services/demoFeatures'

export default function NotificationsPage() {
  const { account, user } = usePosts()
  const [error, setError] = useState('')
  const hasUnread = account.notifications.some(({ read }) => !read)

  function markRead(id) {
    setError('')
    try {
      readNotifications(user, id)
    } catch (err) {
      setError(err.message)
    }
  }

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">Notifications</h1>
        {hasUnread && <button type="button" className="rounded-lg border border-border px-3 py-2 text-sm hover:bg-surface-hover" onClick={() => markRead()}>Mark all as read</button>}
      </div>
      {error && <p role="alert">{error}</p>}
      {!account.notifications.length && <p className="rounded-xl border border-border p-4 text-sm text-muted">Messages, comments on your posts, and replies will appear here.</p>}
      <ul className="space-y-2">
        {account.notifications.map(({ id, message, to, createdAt, read }) => (
          <li key={id}>
            <Link to={to} onClick={() => !read && markRead(id)} className={`block rounded-lg border border-border p-3 hover:bg-surface-hover ${read ? 'bg-surface' : 'bg-surface-hover font-semibold'}`}>
              <span>{message}</span>
              <span className="mt-1 block text-xs font-normal text-muted">
                {new Date(createdAt).toLocaleString()}{read ? '' : ' · Unread'}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}
