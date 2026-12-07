import { useCallback, useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { X } from 'lucide-react'
import { useAuth } from './AuthContext'
import { LoginPromptContext } from './LoginPromptContext'

// Wrap a page with this. Any component inside can call requireLogin(message):
// it returns true when a user is logged in, otherwise it shows the log in / sign up pop-up.
export function LoginPromptProvider({ children }) {
  const { user } = useAuth()
  const location = useLocation()
  const [message, setMessage] = useState('')

  const requireLogin = useCallback(
    (text) => {
      if (user) return true
      setMessage(text || 'Log in or sign up to continue.')
      return false
    },
    [user]
  )

  useEffect(() => {
    if (!message) return

    function handleKey(e) {
      if (e.key === 'Escape') setMessage('')
    }

    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [message])

  return (
    <LoginPromptContext.Provider value={requireLogin}>
      {children}

      {message && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-4"
          onClick={() => setMessage('')}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="login-prompt-title"
            className="relative w-full max-w-sm rounded-lg border border-border bg-surface p-6 text-text shadow-lg"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              aria-label="Close"
              onClick={() => setMessage('')}
              className="absolute right-3 top-3 rounded-full p-1 text-muted hover:bg-surface-hover"
            >
              <X size={20} />
            </button>

            <h2 id="login-prompt-title" className="mb-1 text-xl font-bold">
              Log in or sign up
            </h2>
            <p className="mb-5 text-sm text-muted">{message}</p>

            <Link
              to="/login"
              state={{ from: location.pathname + location.search }}
              className="mb-3 block w-full rounded-full bg-primary py-3 text-center font-bold text-white hover:bg-primary-hover"
            >
              Log In
            </Link>
            <Link
              to="/register"
              state={{ from: location.pathname + location.search }}
              className="block w-full rounded-full border border-border py-3 text-center font-bold hover:bg-surface-hover"
            >
              Sign Up
            </Link>
          </div>
        </div>
      )}
    </LoginPromptContext.Provider>
  )
}
