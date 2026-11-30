import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import PostList from '../features/posts/PostList'
import { usePosts } from '../features/posts/usePosts'
import { deleteCustomFeed, saveCustomFeed } from '../services/demoFeatures'

const buttonClass = 'inline-flex rounded-lg border border-border px-3 py-2 text-sm font-semibold hover:bg-surface-hover'

function FeedEditor({ feed, communities, user }) {
  const navigate = useNavigate()
  const [name, setName] = useState(feed?.name ?? '')
  const [selected, setSelected] = useState(feed?.communityIds ?? [])
  const [error, setError] = useState('')

  function submit(event) {
    event.preventDefault()
    setError('')
    try {
      const saved = saveCustomFeed(user, { name, communityIds: selected }, feed?.id)
      navigate(`/feeds?feed=${saved.id}`, { replace: true })
    } catch (err) {
      setError(err.message)
    }
  }

  return (
    <form onSubmit={submit} className="space-y-4 rounded-xl border border-border bg-surface p-4">
      <label className="block text-sm font-semibold">
        Feed name
        <input value={name} onChange={(event) => setName(event.target.value)} required maxLength={50}
          className="mt-1 block w-full rounded-lg border border-border bg-page px-3 py-2" />
      </label>
      <fieldset className="space-y-2">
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
      {error && <p role="alert" className="text-sm text-muted">{error}</p>}
      <div className="flex flex-wrap gap-2">
        <button type="submit" className={buttonClass}>Save feed</button>
        <Link className={buttonClass} to={feed ? `/feeds?feed=${feed.id}` : '/feeds'}>Cancel</Link>
      </div>
    </form>
  )
}

export default function CustomFeedsPage() {
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const { posts, communities, account, user } = usePosts()
  const [error, setError] = useState('')
  const feedId = params.get('feed')
  const feed = account.customFeeds.find(({ id }) => id === feedId)
  const creating = params.has('new')
  const editing = Boolean(feed && params.has('edit'))
  const selectedCommunities = new Set(
    communities.filter(({ id }) => feed?.communityIds.includes(id)).map(({ name }) => `r/${name}`),
  )
  const visiblePosts = posts.filter((post) => selectedCommunities.has(post.community) && !account.hidden.includes(post.id))
  const title = creating ? 'Create custom feed' : editing ? 'Edit custom feed' : feed?.name ?? 'Custom feeds'

  function remove() {
    if (!window.confirm('Delete this custom feed?')) return
    setError('')
    try {
      deleteCustomFeed(user, feed.id)
      navigate('/feeds', { replace: true })
    } catch (err) {
      setError(err.message)
    }
  }

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold wrap-break-word">{title}</h1>
        {!creating && !editing && <Link className={buttonClass} to="/feeds?new=1">Create custom feed</Link>}
      </div>
      {error && <p role="alert">{error}</p>}
      {(creating || editing) && <FeedEditor key={editing ? feed.id : 'new'} feed={editing ? feed : null} communities={communities} user={user} />}
      {!creating && !editing && feed && (
        <>
          <div className="flex flex-wrap gap-2">
            <Link className={buttonClass} to={`/feeds?feed=${feed.id}&edit=1`}>Edit feed</Link>
            <button className={buttonClass} type="button" onClick={remove}>Delete feed</button>
            <Link className={buttonClass} to="/feeds">All feeds</Link>
          </div>
          <PostList posts={visiblePosts} user={user} account={account} empty="No visible posts from these communities yet." />
        </>
      )}
      {!creating && !feed && (
        <div className="space-y-2">
          {feedId && <p role="alert">Feed not found.</p>}
          {account.customFeeds.map(({ id, name }) => (
            <Link key={id} className="block rounded-lg border border-border p-3 hover:bg-surface-hover" to={`/feeds?feed=${id}`}>{name}</Link>
          ))}
          {!account.customFeeds.length && <p className="text-muted">Your custom feeds will appear here.</p>}
        </div>
      )}
    </section>
  )
}
