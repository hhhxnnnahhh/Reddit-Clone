
import { useEffect, useState } from 'react';
import './SearchCommunitiesPage.css';

const API_URL =
  import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

function SearchCommunitiesPage() {
  const [searchTerm, setSearchTerm] = useState('');
  const [communities, setCommunities] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const query = searchTerm.trim();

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
        setCommunities(data);
      } catch (err) {
        if (err.name !== 'AbortError') {
          setError('Could not load communities. Please try again.');
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    searchCommunities();

    return () => controller.abort();
  }, [searchTerm]);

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
            <div className="community-card" key={community.id}>
              <div className="community-avatar">r/</div>

              <div className="community-info">
                <h3>r/{community.name}</h3>
                <h4>{community.title}</h4>
                <p>{community.description}</p>
                <p>{community.members.toLocaleString()} members</p>
              </div>
            </div>
          ))
        ) : (
          <p className="no-results">No communities found.</p>
        )}
      </div>
    </div>
  );
}

export default SearchCommunitiesPage;
