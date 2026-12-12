import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Bookmark, Clock, EyeOff, Shirt, FileText, Moon, LogOut, Settings, Orbit, Bell, MessageCircle, Megaphone, Newspaper, Gamepad2, CircleArrowOutUpRight, List } from 'lucide-react'
import Avatar from './Avatar'
import { useTheme } from './ThemeContext'
import { useAuth } from '../features/auth/AuthContext'
import { useKarma } from './karma'

const itemClass =
  'flex w-full items-center gap-3 px-4 py-3 text-left text-sm hover:bg-surface-hover'

const smallScreenLinks = [
  ['/popular', 'Popular', CircleArrowOutUpRight],
  ['/news', 'News', Newspaper],
  ['/games', 'Games', Gamepad2],
]

const accountLinks = [
  ['/feeds', 'Custom feeds', List],
  ['/chat', 'Chat', MessageCircle],
  ['/notifications', 'Notifications', Bell],
  ['/advertise', 'Advertise', Megaphone],
]

function AvatarWithDot({ user, size }) {
  return (
    <span className="relative inline-flex">
      <Avatar user={user} size={size} />
      <span className="absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full border-2 border-page bg-online" />
    </span>
  )
}

function UserMenu() {
  const [open, setOpen] = useState(false)
  const menuRef = useRef(null)
  const { user, logout } = useAuth()
  const { theme, toggleTheme } = useTheme()
  const karma = useKarma()
  const navigate = useNavigate()

  useEffect(() => {
    function handleClickOutside(e) {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  function closeMenu() {
    setOpen(false)
  }

  function handleLogout() {
    logout()
    closeMenu()
    navigate('/login')
  }

  const displayModeRow = (
    <button onClick={toggleTheme} role="switch" aria-checked={theme === 'dark'} className={itemClass}>
      <Moon size={20} />
      <span className="flex-1">Display Mode</span>
      <span
        className={`flex h-5 w-9 items-center rounded-full px-0.5 ${
          theme === 'dark' ? 'justify-end bg-primary' : 'justify-start bg-border'
        }`}
      >
        <span className="h-4 w-4 rounded-full bg-white" />
      </span>
    </button>
  )

  return (
    <div ref={menuRef} className="relative">
      <button
        onClick={() => setOpen(!open)}
        aria-label="Open menu"
        className="flex h-10 items-center justify-center rounded-full px-1 hover:bg-surface-hover"
      >
        {user ? <AvatarWithDot user={user} size={32} /> : <span className="px-2 text-xl">⋯</span>}
      </button>

      {open && (
        <div className="absolute right-0 top-full mt-2 max-h-[calc(100dvh-4rem)] w-72 overflow-y-auto rounded-lg border border-border bg-surface py-2 shadow-lg">
          <Link to="/communities" onClick={closeMenu} className={itemClass}>
            <Orbit size={20} />
            Explore Communities
          </Link>
          {smallScreenLinks.map(([to, label, Icon]) => (
            <Link key={to} to={to} className={`${itemClass} lg:hidden`} onClick={closeMenu}><Icon size={20} /> {label}</Link>
          ))}
          {user ? (
            <>
              <Link to={`/user/${user.username}`} onClick={closeMenu} className={itemClass}>
                <AvatarWithDot user={user} size={36} />
                <span>
                  <span className="block font-medium">u/{user.username}</span>
                  <span className="block text-xs text-muted">
                    {karma.total.toLocaleString()} karma
                  </span>
                </span>
              </Link>
              <Link to="/avatar" onClick={closeMenu} className={itemClass}>
                <Shirt size={20} />
                Edit Avatar
              </Link>
              <Link to="/drafts" onClick={closeMenu} className={itemClass}>
                <FileText size={20} />
                Drafts
              </Link>
              <Link to="/saved" onClick={closeMenu} className={itemClass}>
                <Bookmark size={20} />
                Saved
              </Link>
              <Link to="/history" onClick={closeMenu} className={itemClass}>
                <Clock size={20} />
                History
              </Link>
              <Link to="/hidden" onClick={closeMenu} className={itemClass}>
                <EyeOff size={20} />
                Hidden
              </Link>
              {accountLinks.map(([to, label, Icon]) => (
                <Link key={to} to={to} className={`${itemClass} lg:hidden`} onClick={closeMenu}><Icon size={20} /> {label}</Link>
              ))}
              {displayModeRow}
              <button onClick={handleLogout} className={itemClass}>
                <LogOut size={20} />
                Log Out
              </button>
              <div className="my-2 border-t border-border" />
              <Link to="/settings" onClick={closeMenu} className={itemClass}>
                <Settings size={20} />
                Settings
              </Link>
            </>
          ) : (
            <>
              <Link to="/login" onClick={closeMenu} className={itemClass}>
                Log In / Sign Up
              </Link>
              {displayModeRow}
            </>
          )}
        </div>
      )}
    </div>
  )
}

export default UserMenu
