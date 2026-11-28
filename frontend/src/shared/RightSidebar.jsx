import { Link } from 'react-router-dom'
import { usePosts } from '../features/posts/usePosts'
import { communityPath } from '../services/postStore'

function RightSidebar() {
  const { communities } = usePosts()
  const popular = [...communities].sort((a, b) => b.members - a.members).slice(0, 5)

  return (
    <aside className="hidden w-80 shrink-0 py-4 lg:block">
      <div className="rounded border border-border bg-surface p-4">
        <h2 className="mb-2 text-xs font-bold uppercase text-muted">Popular Communities</h2>
        <ul className="space-y-2 text-sm">
          {popular.map(({ id, name, members }) => (
            <li key={id}>
              <Link to={communityPath(name)} className="block rounded-lg px-2 py-1.5 hover:bg-surface-hover">
                <span className="block font-medium">r/{name}</span>
                <span className="text-xs text-muted">{members.toLocaleString()} members</span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </aside>
  )
}

export default RightSidebar
