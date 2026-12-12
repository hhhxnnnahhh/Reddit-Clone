import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import api from './api'

function formatMembers(count) {
  if (count >= 1000) return `${(count / 1000).toFixed(count >= 10000 ? 0 : 1).replace('.0', '')}K`
  return String(count)
}

function RightSidebar() {
  const [communities, setCommunities] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)

  // Load all communities from the database, then show the 5 with the most members.
  useEffect(() => {
    async function load() {
      try {
        const res = await api.get('/communities')
        setCommunities(res.data)
      } catch {
        setError(true)
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [])

  const popular = [...communities].sort((a, b) => b.members - a.members).slice(0, 5)

  return (
    <aside className="hidden w-80 shrink-0 py-4 lg:block">
      <div className="rounded border border-border bg-surface p-4">
        <h2 className="mb-2 text-xs font-bold uppercase text-muted">Popular Communities</h2>
        {loading && <p role="status" className="text-sm text-muted">Loading communities...</p>}
        {error && <p role="alert" className="text-sm text-muted">Could not load popular communities.</p>}
        {!loading && !error && popular.length === 0 && (
          <p className="text-sm text-muted">Nothing here yet.</p>
        )}
        {popular.length > 0 && (
          <ul>
            {popular.map((community, index) => (
              <li key={community.id}>
                <Link
                  to={`/community/${encodeURIComponent(community.name)}`}
                  className="flex items-center gap-3 rounded px-1 py-2 hover:bg-surface-hover"
                >
                  <span className="w-4 text-sm font-medium text-muted">{index + 1}</span>
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-bold text-white">
                    {community.name.charAt(0).toUpperCase()}
                  </span>
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-medium">r/{community.name}</span>
                    <span className="block text-xs text-muted">{formatMembers(community.members)} members</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
        <Link to="/communities" className="mt-2 block text-sm font-medium text-link hover:underline">
          See all communities
        </Link>
      </div>
    </aside>
  )
}

export default RightSidebar
