import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import CommunityCard from '../../features/communities/CommunityCard'
import { matchCommunities, useCommunityApi, useCommunityRequest } from '../../features/communities/useCommunities'
import { usePosts } from '../../features/posts/usePosts'
import './SearchCommunitiesPage.css'

export default function SearchCommunitiesPage() {
  const [params] = useSearchParams()
  const [term, setTerm] = useState(null)
  const searchTerm = term ?? params.get('q') ?? ''
  const query = searchTerm.trim().replace(/^r\//i, '')
  const { communities, account, user } = usePosts()
  const path = query ? `/search/communities?q=${encodeURIComponent(query)}` : null
  const { data, error, loading } = useCommunityRequest(path, user?.id)
  const results = useCommunityApi ? data ?? [] : matchCommunities(communities, query)

  return (
    <div className="search-communities-page">
      <div className="search-header">
        <h1>Search Communities</h1>
        <p>Find communities that match your interests.</p>
      </div>
      <input
        type="search"
        aria-label="Search communities"
        placeholder="Search communities..."
        value={searchTerm}
        onChange={(event) => setTerm(event.target.value)}
        className="community-search-input"
      />
      <div className="search-communities-list">
        {!query && <p className="no-results">Search for a community by name or description.</p>}
        {loading && <p role="status" className="no-results">Searching communities...</p>}
        {error && <p role="alert" className="no-results">{error}</p>}
        {query && !loading && !error && !results.length && <p className="no-results">No communities found.</p>}
        {query && results.map((community) => (
          <CommunityCard key={community.id} community={community} account={account} user={user} />
        ))}
      </div>
    </div>
  )
}
