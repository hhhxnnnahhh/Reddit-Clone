import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { MessageCircle, SquarePlus, Bell } from 'lucide-react'
import { useAuth } from '../features/auth/AuthContext'
import { useNotifications } from '../features/notifications/useNotifications'
import UserMenu from './UserMenu'

const iconButtonClass = 'hidden h-10 w-10 items-center justify-center rounded-full hover:bg-surface-hover sm:flex'

function Navbar() {
  const [query, setQuery] = useState('')
  const navigate = useNavigate()
  const { user } = useAuth()
  const { notifications } = useNotifications()
  const unreadCount = notifications.filter(({ read }) => !read).length

  function handleSearch(e) {
    e.preventDefault()
    if (query.trim()) {
      navigate(`/search?q=${encodeURIComponent(query.trim())}`)
    }
  }

  return (
    <header className="fixed top-0 z-20 grid h-14 w-full grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2 border-b border-border bg-page px-3 sm:gap-4 sm:px-4">
      <Link to="/" className="text-3xl font-extrabold tracking-tight text-text">
        reddit
      </Link>

      <form onSubmit={handleSearch} className="mx-auto w-full min-w-0 max-w-[700px]">
        <div className="relative">
          <img
            src="/images/reddit-logo.svg"
            alt="Reddit"
            className="absolute left-2 top-1/2 hidden h-8 w-8 -translate-y-1/2 object-contain sm:block"
          />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search Reddit"
            className="h-10 w-full rounded-full border border-transparent bg-surface-hover px-2 text-center text-sm text-text outline-none placeholder:text-muted hover:border-border focus:border-link sm:px-12"
          />
        </div>
      </form>

      <div className="flex items-center gap-1">
        {user ? (
          <>
            <Link
              to="/advertise"
              aria-label="Advertise"
              title="Advertise on Reddit"
              className={iconButtonClass}
            >
              <span className="flex h-5 w-6 items-center justify-center rounded-md border-2 border-current text-[9px] font-bold">
                AD
              </span>
            </Link>
            <Link to="/chat" aria-label="Chat" className={iconButtonClass}>
              <MessageCircle size={22} />
            </Link>
            <Link
              to="/submit"
              aria-label="Create post"
              className="flex h-10 items-center gap-2 rounded-full px-3 text-sm font-medium hover:bg-surface-hover"
            >
              <SquarePlus size={22} />
              <span className="hidden sm:inline">Create</span>
            </Link>
            <Link
              to="/notifications"
              aria-label={unreadCount ? `Notifications, ${unreadCount} unread` : 'Notifications'}
              className={`${iconButtonClass} relative`}
            >
              <Bell size={22} />
              {unreadCount > 0 && <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-primary" />}
            </Link>
          </>
        ) : (
          <Link
            to="/login"
            className="whitespace-nowrap rounded-full bg-primary px-4 py-2 text-sm font-bold text-white hover:bg-primary-hover"
          >
            Log In
          </Link>
        )}
        <UserMenu />
      </div>
    </header>
  )
}

export default Navbar
