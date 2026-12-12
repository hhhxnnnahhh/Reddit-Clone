import { useState } from 'react'
import { Link } from 'react-router-dom'
import { CheckCircle2, X } from 'lucide-react'
import { useAuth } from '../auth/AuthContext'
import { PostPreferenceContext } from './PostPreferenceContext'

export default function PostPreferenceNotice({ children }) {
  const [notice, setNotice] = useState(null)
  const { user } = useAuth()
  const current = notice?.userId === user?.id ? notice : null

  return (
    <PostPreferenceContext.Provider value={setNotice}>
      {children}
      <div className="fixed bottom-4 left-1/2 z-50 w-[calc(100%-2rem)] max-w-md -translate-x-1/2" role="status">
        {current && (
          <div className="flex items-start gap-3 rounded-xl border border-border bg-surface p-4 text-text shadow-lg">
            <CheckCircle2 size={18} className="mt-0.5 shrink-0 text-primary" aria-hidden="true" />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold">{current.message}</p>
              <Link className="mt-1 block wrap-break-word text-sm text-link underline" to={`/post/${encodeURIComponent(current.postId)}`} onClick={() => setNotice(null)}>
                {current.title}
              </Link>
            </div>
            <button type="button" aria-label="Dismiss post confirmation" className="shrink-0 rounded-md p-1 text-muted hover:bg-surface-hover" onClick={() => setNotice(null)}>
              <X size={16} />
            </button>
          </div>
        )}
      </div>
    </PostPreferenceContext.Provider>
  )
}
