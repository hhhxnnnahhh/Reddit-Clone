import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import PostList from '../features/posts/PostList'
import { useAuth } from '../features/auth/AuthContext'
import { usePostListQuery } from '../features/posts/usePosts'
import { usePostApi } from '../features/posts/usePostApi'
import { useCommunities } from '../features/communities/useCommunities'
import { livePost, postApiError, postFlairs } from '../services/postApi'
import api from '../shared/api'

const buttonClass = 'inline-flex rounded-lg border border-border px-3 py-2 text-sm font-semibold hover:bg-surface-hover'

function FeedEditor({ feed, communities, onSave }) {
  const navigate = useNavigate()
  const [name, setName] = useState(feed?.name ?? '')
  const [selected, setSelected] = useState(feed?.communityIds ?? [])
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  async function submit(event) {
    event.preventDefault()
    setError('')
    setSaving(true)
    try {
      const body = { name, communityIds: selected }
      const { data } = feed ? await api.patch(`/custom-feeds/${feed.id}`, body) : await api.post('/custom-feeds', body)
      onSave()
      navigate(`/feeds?feed=${data.feed.id}`, { replace: true })
    } catch (err) {
      setError(postApiError(err))
    } finally {
      setSaving(false)
    }
  }

  return (
    <form onSubmit={submit} className="space-y-4 rounded-xl border border-border bg-surface p-4">
      <label className="block text-sm font-semibold">
        Feed name
        <input value={name} onChange={(event) => setName(event.target.value)} required maxLength={50}
          className="mt-1 block w-full rounded-lg border border-border bg-page px-3 py-2" />
      </label>
      <fieldset className="space-y-2" disabled={saving}>
        <legend className="mb-2 text-sm font-semibold">Communities</legend>
        {communities.map(({ id, name: communityName }) => (
          <label key={id} className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={selected.includes(id)} onChange={(event) => {
              setSelected(event.target.checked ? [...selected, id] : selected.filter((item) => item !== id))
            }} />
            r/{communityName}
          </label>
        ))}
      </fieldset>
      {!communities.length && <p className="text-sm text-muted">There are no communities to add yet.</p>}
      {error && <p role="alert" className="text-sm text-muted">{error}</p>}
      <div className="flex flex-wrap gap-2">
        <button type="submit" className={buttonClass} disabled={saving || !selected.length}>Save feed</button>
        <Link className={buttonClass} to={feed ? `/feeds?feed=${feed.id}` : '/feeds'}>Cancel</Link>
      </div>
    </form>
  )
}

export default function CustomFeedsPage() {
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const { user } = useAuth()
  const { communities, loading: communitiesLoading, error: communitiesError } = useCommunities()
  const feeds = usePostApi(user ? '/custom-feeds' : null)
  const { page, sort, period, flair } = usePostListQuery('new', true)
  const [error, setError] = useState('')
  const [deleting, setDeleting] = useState(false)
  const feedId = params.get('feed')
  const available = feeds.data?.feeds ?? []
  const feed = available.find(({ id }) => id === feedId)
  const creating = params.has('new')
  const editing = Boolean(feed && params.has('edit'))
  const query = new URLSearchParams({ customFeedId: feedId ?? '', sort, page, limit: 5 })
  if (sort === 'top') query.set('period', period)
  if (postFlairs.includes(flair)) query.set('flair', flair)
  const remote = usePostApi(user && feed && !creating && !editing ? `/posts?${query}` : null)
  const visiblePosts = (remote.data?.posts ?? []).map(livePost)
  const title = creating ? 'Create custom feed' : editing ? 'Edit custom feed' : feed?.name ?? 'Custom feeds'

  async function remove() {
    if (!window.confirm('Delete this custom feed?')) return
    setError('')
    setDeleting(true)
    try {
      await api.delete(`/custom-feeds/${feed.id}`)
      feeds.refresh()
      navigate('/feeds', { replace: true })
    } catch (err) {
      setError(postApiError(err))
    } finally {
      setDeleting(false)
    }
  }

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold wrap-break-word">{title}</h1>
        {!creating && !editing && <Link className={buttonClass} to="/feeds?new=1">Create custom feed</Link>}
      </div>
      {(error || feeds.error) && <p role="alert">{error || feeds.error}</p>}
      {feeds.loading && <p role="status">Loading custom feeds...</p>}
      {(creating || editing) && communitiesLoading && <p role="status">Loading communities...</p>}
      {(creating || editing) && communitiesError && <p role="alert">{communitiesError}</p>}
      {(creating || editing) && !communitiesLoading && !communitiesError && <FeedEditor key={editing ? feed.id : 'new'} feed={editing ? feed : null} communities={communities} onSave={feeds.refresh} />}
      {!creating && !editing && feed && (
        <>
          <div className="flex flex-wrap gap-2">
            <Link className={buttonClass} to={`/feeds?feed=${feed.id}&edit=1`}>Edit feed</Link>
            <button className={buttonClass} type="button" onClick={remove} disabled={deleting}>Delete feed</button>
            <Link className={buttonClass} to="/feeds">All feeds</Link>
          </div>
          <PostList posts={visiblePosts} user={user} enhanced empty="No visible posts from these communities yet." remote={{ ...remote, pagination: remote.data?.pagination }} />
        </>
      )}
      {!creating && !feed && !feeds.loading && !feeds.error && (
        <div className="space-y-2">
          {feedId && <p role="alert">Feed not found.</p>}
          {available.map(({ id, name }) => (
            <Link key={id} className="block rounded-lg border border-border p-3 hover:bg-surface-hover" to={`/feeds?feed=${id}`}>{name}</Link>
          ))}
          {!available.length && <p className="text-muted">Your custom feeds will appear here.</p>}
        </div>
      )}
    </section>
  )
}
