import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { getProfiles } from '../../services/profileDirectory';
import CommunityCard from '../../features/communities/CommunityCard';
import { usePosts } from '../../features/posts/usePosts';
import './SearchResultsPage.css';

const API_URL =
  import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

function SearchResultsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const searchTerm = searchParams.get('q') || '';

  const [results, setResults] = useState({
    users: [],
    communities: [],
    posts: [],
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const { communities: localCommunities, account, user } = usePosts();

  useEffect(() => {
    const query = searchTerm.trim();

    if (!query) {
      setResults({ users: [], communities: [], posts: [] });
      setError('');
      setLoading(false);
      return;
    }

    const controller = new AbortController();

    async function search() {
      try {
        setLoading(true);
        setError('');

        const response = await fetch(
          `${API_URL}/search?q=${encodeURIComponent(query)}`,
          { signal: controller.signal }
        );

        if (!response.ok) {
          throw new Error('Search request failed.');
        }

        const data = await response.json();

        setResults({
          users: Array.isArray(data.users) ? data.users : [],
          communities: Array.isArray(data.communities)
            ? data.communities
            : [],
          posts: Array.isArray(data.posts) ? data.posts : [],
        });
      } catch (err) {
        if (err.name !== 'AbortError') {
          const normalizedQuery = query
            .toLowerCase()
            .replace(/^r\//, '')
            .replace(/^u\//, '');

          const localUsers = getProfiles().filter((profile) =>
            profile.username.toLowerCase().includes(normalizedQuery) ||
            profile.displayName.toLowerCase().includes(normalizedQuery)
          );

          const localCommunityResults = localCommunities.filter(
            (community) =>
              community.name.toLowerCase().includes(normalizedQuery) ||
              community.title.toLowerCase().includes(normalizedQuery) ||
              community.description.toLowerCase().includes(normalizedQuery)
          );

          setResults({
            users: localUsers,
            communities: localCommunityResults,
            posts: [],
          });

          setError('');
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    search();

    return () => controller.abort();
  }, [searchTerm, localCommunities]);

  function handleSearchChange(event) {
    setSearchParams(
      { q: event.target.value },
      { replace: true }
    );
  }

  return (
    <div className="search-results-page">
      <div className="search-results-header">
        <h1>Search Results</h1>
        <p>Find users, communities, and posts.</p>
      </div>

      <input
        type="text"
        placeholder="Search everything..."
        value={searchTerm}
        onChange={handleSearchChange}
        className="results-search-input"
      />

      {!searchTerm.trim() ? (
        <p className="no-results">
          Enter something in the search bar to see results.
        </p>
      ) : loading ? (
        <p className="no-results">Searching...</p>
      ) : error ? (
        <p className="no-results">{error}</p>
      ) : (
        <>
          <section className="results-section">
            <h2>Users</h2>

            {results.users.length > 0 ? (
              results.users.map((profile) => (
                <div className="result-card" key={profile.id}>
                  <div className="result-avatar">
                    {profile.username.charAt(0).toUpperCase()}
                  </div>

                  <div>
                    <h3>
                      <Link
                        to={`/user/${encodeURIComponent(profile.username)}`}
                      >
                        {profile.displayName}
                      </Link>
                    </h3>
                    <p>@{profile.username}</p>
                    <p>{profile.bio}</p>
                  </div>
                </div>
              ))
            ) : (
              <p className="no-results">No matching users found.</p>
            )}
          </section>

          <section className="results-section">
            <h2>Communities</h2>

            {results.communities.length > 0 ? (
              results.communities.map((community) => (
                <CommunityCard
                  key={community.id}
                  community={community}
                  account={account}
                  user={user}
                />
              ))
            ) : (
              <p className="no-results">
                No matching communities found.
              </p>
            )}
          </section>

          <section className="results-section">
            <h2>Posts</h2>

            {results.posts.length > 0 ? (
              results.posts.map((post) => (
                <div className="result-card" key={post.id}>
                  <div className="result-avatar">↗</div>

                  <div>
                    <h3>{post.title}</h3>
                    <p>{post.community}</p>
                    <p>{post.content}</p>
                    <p>
                      {post.upvotes} upvotes · {post.commentsCount} comments
                    </p>
                  </div>
                </div>
              ))
            ) : (
              <p className="no-results">No matching posts found.</p>
            )}
          </section>
        </>
      )}
    </div>
  );
}

export default SearchResultsPage;