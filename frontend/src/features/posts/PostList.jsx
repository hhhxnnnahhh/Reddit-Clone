import { useId } from 'react'
import { usePostListQuery } from './usePosts'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import PostCard from './PostCard'

const controlClass = 'min-h-9 rounded-lg border border-border bg-surface px-3 text-sm font-medium hover:bg-surface-hover disabled:opacity-45'

const MOD_FILTERS = [
  { id: 'all', label: 'All' },
  { id: 'active', label: 'Active' },
  { id: 'removed', label: 'Removed' },
  { id: 'spam', label: 'Spam' },
  { id: 'reported', label: 'Reported' },
]

export default function PostList({ posts, account, user, empty, pageSize = 5, allowModeration, defaultSort, remote, modFilter, postFlairs = [] }) {
  const sortId = useId()
  const query = usePostListQuery(defaultSort)
  const { sort, changePage } = query
  const totalPages = Math.max(1, remote ? remote.pagination?.totalPages ?? 1 : Math.ceil(posts.length / pageSize))
  const page = remote ? query.page : Math.min(totalPages, query.page)
  const pagePosts = remote ? posts : [...posts].sort((a, b) => {
    const byDate = new Date(b.createdAt) - new Date(a.createdAt)
    return sort === 'top' ? b.upvotes - a.upvotes || byDate : byDate
  }).slice((page - 1) * pageSize, page * pageSize)

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <label className="text-sm text-muted" htmlFor={sortId}>Sort by</label>
        <select id={sortId} value={sort} onChange={(e) => changePage(1, e.target.value)} className={controlClass}>
          <option value="new">New</option>
          <option value="top">Top</option>
        </select>
        {allowModeration && modFilter && (
          <div className="ml-auto flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter posts by moderation status">
            {MOD_FILTERS.map((f) => (
              <button
                key={f.id}
                type="button"
                aria-pressed={modFilter.value === f.id}
                onClick={() => {
                  modFilter.onChange(f.id)
                  if (page !== 1) changePage(1)
                }}
                className={`min-h-8 rounded-lg border px-2.5 text-xs font-semibold transition-colors ${
                  modFilter.value === f.id
                    ? 'border-primary bg-primary text-white'
                    : 'border-border bg-surface hover:bg-surface-hover'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        )}
      </div>
      <div className="space-y-3">
        {pagePosts.map((post) => <PostCard key={post.id} post={post} account={account} user={user} allowModeration={allowModeration} postFlairs={postFlairs} onChange={remote?.refresh} />)}
        {remote?.error && <p role="alert">{remote.error} <button type="button" className={controlClass} onClick={remote.refresh}>Retry</button></p>}
        {remote?.loading && <p role="status">Loading posts…</p>}
        {!pagePosts.length && !remote?.loading && !remote?.error && <p className="rounded-xl border border-border p-5 text-muted">{empty}</p>}
      </div>
      {!remote?.loading && !remote?.error && (totalPages > 1 || page > 1) && (
        <nav aria-label="Post pages" className="mt-5 flex items-center justify-between gap-2">
          <button type="button" className={`${controlClass} flex items-center gap-1`} onClick={() => changePage(Math.min(totalPages, page - 1))} disabled={page === 1}>
            <ChevronLeft size={16} /> Previous
          </button>
          <span className="text-sm text-muted" aria-live="polite">{page <= totalPages ? `Page ${page} of ${totalPages}` : 'No posts on this page'}</span>
          <button type="button" className={`${controlClass} flex items-center gap-1`} onClick={() => changePage(page + 1)} disabled={page >= totalPages}>
            Next <ChevronRight size={16} />
          </button>
        </nav>
      )}
    </div>
  )
}
