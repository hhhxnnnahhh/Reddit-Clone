import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowUp, MessageSquare, AtSign, UserPlus, Bell } from 'lucide-react'
import { usePosts } from '../features/posts/usePosts'
import { getDemoNotifications, readNotifications } from '../services/demoFeatures'

const TABS = ['All', 'Upvotes', 'Comments', 'Mentions', 'Messages']

function notifIcon(type) {
  if (type === 'upvote') return <ArrowUp size={16} className="text-primary" />
  if (type === 'comment') return <MessageSquare size={16} className="text-blue-500" />
  if (type === 'message') return <MessageSquare size={16} className="text-link" />
  if (type === 'mention') return <AtSign size={16} className="text-purple-500" />
  if (type === 'follow') return <UserPlus size={16} className="text-green-500" />
  return <Bell size={16} className="text-muted" />
}

function NotificationRow({ notif, onRead }) {
  return (
    <Link
      to={notif.link}
      onClick={() => !notif.read && onRead(notif.id)}
      className={`flex items-start gap-3 px-4 py-3 hover:bg-surface-hover transition-colors ${
        !notif.read ? 'bg-surface' : ''
      }`}
    >
      <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-surface-hover">
        {notifIcon(notif.type)}
      </div>
      <div className="min-w-0 flex-1">
        <p className={`text-sm leading-snug ${!notif.read ? 'font-medium text-text' : 'text-muted'}`}>
          {notif.text}
        </p>
        <div className="mt-1 flex items-center gap-2 text-xs text-muted">
          {notif.community && <span>{notif.community}</span>}
          {notif.community && <span>·</span>}
          <span>{notif.time}</span>
        </div>
      </div>
      {!notif.read && (
        <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-primary" />
      )}
    </Link>
  )
}

function NotificationsPage() {
  const [activeTab, setActiveTab] = useState('All')
  const [error, setError] = useState('')
  const { user, account } = usePosts()
  const notifications = getDemoNotifications(account, user)

  function markRead(id) {
    setError('')
    try {
      readNotifications(user, id)
    } catch (err) {
      setError(err.message)
    }
  }

  const filtered = notifications.filter((n) => {
    if (activeTab === 'All') return true
    if (activeTab === 'Upvotes') return n.type === 'upvote'
    if (activeTab === 'Comments') return n.type === 'comment'
    if (activeTab === 'Mentions') return n.type === 'mention'
    if (activeTab === 'Messages') return n.type === 'message'
    return true
  })

  const unreadCount = notifications.filter((n) => !n.read).length

  return (
    <div className="mx-auto max-w-2xl px-4 py-6">
      <div className="rounded-xl border border-border bg-page overflow-hidden">
        <div className="flex items-center justify-between border-b border-border px-4 py-3">
          <div className="flex items-center gap-2">
            <h1 className="text-lg font-bold">Notifications</h1>
            {unreadCount > 0 && (
              <span className="rounded-full bg-primary px-2 py-0.5 text-xs font-bold text-white">
                {unreadCount}
              </span>
            )}
          </div>
          {unreadCount > 0 && (
            <button
              onClick={() => markRead()}
              className="text-sm font-medium text-link hover:underline"
            >
              Mark all as read
            </button>
          )}
        </div>

        <div className="flex flex-wrap border-b border-border px-4">
          {TABS.map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`mr-5 border-b-2 py-3 text-sm font-medium transition-colors ${
                activeTab === tab
                  ? 'border-primary text-text'
                  : 'border-transparent text-muted hover:text-text'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        {error && <p role="alert" className="px-4 py-2 text-sm text-muted">{error}</p>}
        {filtered.length === 0 ? (
          <div className="flex flex-col items-center py-16 text-center">
            <Bell size={40} className="mb-3 text-muted opacity-40" />
            <p className="font-medium text-text">No notifications yet</p>
            <p className="mt-1 text-sm text-muted">
              You&apos;ll see updates on your posts and comments here.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-border">
            {filtered.map((notif) => (
              <NotificationRow key={notif.id} notif={notif} onRead={markRead} />
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

export default NotificationsPage
