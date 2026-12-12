import { useState } from 'react'
import { Link } from 'react-router-dom'
import CommunityCard from '../features/communities/CommunityCard'
import { useCommunities } from '../features/communities/useCommunities'

const topics = ['All', 'Technology', 'Gaming', 'Art', 'Music', 'Movies', 'Coding', 'Cooking', 'Books', 'Travel', 'Fitness', 'Fashion', 'Science', 'News']

export default function Explore() {
  const [activeTopic, setActiveTopic] = useState('All')
  const { communities, user, account, loading, error } = useCommunities()
  const visible = communities.filter(({ topics }) => activeTopic === 'All' || topics?.includes(activeTopic))

  return (
    <section className="space-y-4">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">Explore Communities</h1>
        {user && <Link to="/communities/create" className="rounded-lg border border-border px-3 py-2 text-sm font-semibold hover:bg-surface-hover">Create Community</Link>}
      </header>
      <div className="flex flex-wrap gap-2" aria-label="Community topics">
        {topics.map((topic) => (
          <button key={topic} type="button" aria-pressed={activeTopic === topic} onClick={() => setActiveTopic(topic)}
            className="rounded-full border border-border px-3 py-1.5 text-sm hover:bg-surface-hover aria-pressed:bg-surface-hover aria-pressed:font-semibold">
            {topic}
          </button>
        ))}
      </div>
      <div className="space-y-3">
        {visible.map((community) => <CommunityCard key={community.id} community={community} user={user} account={account} />)}
        {loading && <p role="status">Loading communities...</p>}
        {error && <p role="alert">{error}</p>}
        {!loading && !error && !visible.length && <p className="rounded-xl border border-border p-4 text-muted">No communities found for {activeTopic}.</p>}
      </div>
    </section>
  )
}
