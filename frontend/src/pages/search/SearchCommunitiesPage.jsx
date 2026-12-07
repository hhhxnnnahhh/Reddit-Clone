import { useEffect, useState } from 'react';
import CommunityCard from '../../features/communities/CommunityCard';
import { usePosts } from '../../features/posts/usePosts';
import './SearchCommunitiesPage.css';

const API_URL =
  import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

function SearchCommunitiesPage() {
  const [searchTerm, setSearchTerm] = useState('');
  const [communities, setCommunities] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const { communities: localCommunities, account, user } = usePosts();

  useEffect(() => {
    const query = searchTerm.trim().replace(/^r\//i, '');

    if (!query) {
      setCommunities([]);
      setError('');
      setLoading(false);
      return;
    }

    const controller = new AbortController();

    async function searchCommunities() {
      try {
        setLoading(true);
        setError('');

        const response = await fetch(
          `${API_URL}/search/communities?q=${encodeURIComponent(query)}`,
          { signal: controller.signal }
        );

        if (!response.ok) {
          throw new Error('Community search request failed.');
        }

        const data = await response.json();
        setCommunities(Array.isArray(data) ? data : []);
      } catch (err) {
        if (err.name !== 'AbortError') {
          const normalizedQuery = query.toLowerCase();

          const localResults = localCommunities.filter((community) =>
            community.name.toLowerCase().includes(normalizedQuery) ||
            community.title.toLowerCase().includes(normalizedQuery) ||
            community.description.toLowerCase().includes(normalizedQuery)
          );

          setCommunities(localResults);
          setError('');
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    searchCommunities();

    return () => controller.abort();
  }, [searchTerm, localCommunities]);

  return (
    <div className="search-communities-page">
      <div className="search-header">
        <h1>Search Communities</h1>
        <p>Find communities that match your interests.</p>
      </div>

      <input
        type="text"
        placeholder="Search communities..."
        value={searchTerm}
        onChange={(e) => setSearchTerm(e.target.value)}
        className="community-search-input"
      />

      <div className="search-communities-list">
        {!searchTerm.trim() ? (
          <p className="no-results">
            Search for a community by name or description.
          </p>
        ) : loading ? (
          <p className="no-results">Searching communities...</p>
        ) : error ? (
          <p className="no-results">{error}</p>
        ) : communities.length > 0 ? (
          communities.map((community) => (
            <CommunityCard
              key={community.id}
              community={community}
              account={account}
              user={user}
            />
          ))
        ) : (
          <p className="no-results">No communities found.</p>
        )}
      </div>
    </div>
  );
}

export default SearchCommunitiesPage;