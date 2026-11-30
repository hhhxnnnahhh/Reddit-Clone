import { useId } from 'react'
import { useSearchParams } from 'react-router-dom'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import PostCard from './PostCard'

const controlClass = 'min-h-9 rounded-lg border border-border bg-surface px-3 text-sm font-medium hover:bg-surface-hover disabled:opacity-45'

export default function PostList({ posts, account, user, empty, pageSize = 5, allowModeration, defaultSort = 'new' }) {
  const sortId = useId()
  const [params, setParams] = useSearchParams()
  const requestedSort = params.get('sort')
  const sort = ['new', 'top'].includes(requestedSort) ? requestedSort : defaultSort
  const totalPages = Math.max(1, Math.ceil(posts.length / pageSize))
  const requestedPage = Number(params.get('page'))
  const page = Number.isSafeInteger(requestedPage)
    ? Math.min(totalPages, Math.max(1, requestedPage))
    : 1
  const sorted = [...posts].sort((a, b) => {
    const byDate = new Date(b.createdAt) - new Date(a.createdAt)
    return sort === 'top' ? b.upvotes - a.upvotes || byDate : byDate
  })
  const pagePosts = sorted.slice((page - 1) * pageSize, page * pageSize)

  function changePage(nextPage, nextSort = sort) {
    const next = new URLSearchParams(params)
    if (nextSort === defaultSort) next.delete('sort')
    else next.set('sort', nextSort)
    next.delete('page')
    if (nextPage > 1) next.set('page', String(nextPage))
    setParams(next)
  }

  return (
    <div>
      <div className="mb-4 flex items-center gap-2">
        <label className="text-sm text-muted" htmlFor={sortId}>Sort by</label>
        <select id={sortId} value={sort} onChange={(e) => changePage(1, e.target.value)} className={controlClass}>
          <option value="new">New</option>
          <option value="top">Top</option>
        </select>
      </div>
      <div className="space-y-3">
        {pagePosts.map((post) => <PostCard key={post.id} post={post} account={account} user={user} allowModeration={allowModeration} />)}
        {!pagePosts.length && <p className="rounded-xl border border-border p-5 text-muted">{empty}</p>}
      </div>
      {totalPages > 1 && (
        <nav aria-label="Post pages" className="mt-5 flex items-center justify-between gap-2">
          <button type="button" className={`${controlClass} flex items-center gap-1`} onClick={() => changePage(page - 1)} disabled={page === 1}>
            <ChevronLeft size={16} /> Previous
          </button>
          <span className="text-sm text-muted" aria-live="polite">Page {page} of {totalPages}</span>
          <button type="button" className={`${controlClass} flex items-center gap-1`} onClick={() => changePage(page + 1)} disabled={page === totalPages}>
            Next <ChevronRight size={16} />
          </button>
        </nav>
      )}
    </div>
  )
}
