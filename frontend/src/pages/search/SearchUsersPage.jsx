import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { getProfiles } from '../../services/profileDirectory';
import './SearchUsersPage.css';

const API_URL =
  import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

function SearchUsersPage() {
  const [searchTerm, setSearchTerm] = useState('');
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [usingFallback, setUsingFallback] = useState(false);

  // Search the local profiles as a fallback
  const localUsers = getProfiles().filter((user) =>
    user.username.toLowerCase().includes(searchTerm.trim().toLowerCase()) ||
    user.displayName.toLowerCase().includes(searchTerm.trim().toLowerCase())
  );

  useEffect(() => {
    const query = searchTerm.trim();

    if (!query) {
      setUsers([]);
      setError('');
      setLoading(false);
      setUsingFallback(false);
      return;
    }

    const controller = new AbortController();

    async function searchUsers() {
      try {
        setLoading(true);
        setError('');
        setUsingFallback(false);

        const response = await fetch(
          `${API_URL}/search/users?q=${encodeURIComponent(query)}`,
          { signal: controller.signal }
        );

        if (!response.ok) {
          throw new Error('User search request failed.');
        }

        const data = await response.json();
        setUsers(Array.isArray(data) ? data : []);
      } catch (err) {
        if (err.name !== 'AbortError') {
          setUsers([]);
          setUsingFallback(true);
          setError('Backend search unavailable. Showing local profiles.');
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    searchUsers();

    return () => controller.abort();
  }, [searchTerm]);

  const displayedUsers = usingFallback ? localUsers : users;

  return (
    <div className="search-users-page">
      <div className="search-header">
        <h1>Search Users</h1>
        <p>Find and discover other users.</p>
      </div>

      <input
        type="text"
        placeholder="Search by username or name..."
        value={searchTerm}
        onChange={(e) => setSearchTerm(e.target.value)}
        className="user-search-input"
      />

      <div className="search-users-list">
        {!searchTerm.trim() ? (
          <p className="no-results">
            Search for a user by name or username.
          </p>
        ) : loading ? (
          <p className="no-results">Searching users...</p>
        ) : (
          <>
            {usingFallback && (
              <p className="no-results">{error}</p>
            )}

            {displayedUsers.length > 0 ? (
              displayedUsers.map((user) => (
                <div
                  className="search-user-card"
                  key={user.id || user._id || user.username}
                >
                  <div className="user-avatar">
                    {user.username.charAt(0).toUpperCase()}
                  </div>

                  <div className="user-info">
                    <h3>
                      <Link
                        className="hover:underline"
                        to={`/user/${encodeURIComponent(user.username)}`}
                      >
                        {user.displayName}
                      </Link>
                    </h3>

                    <p className="username">@{user.username}</p>
                    <p>{user.bio}</p>
                    <p>{user.karma ?? 0} Karma</p>
                  </div>
                </div>
              ))
            ) : (
              <p className="no-results">
                {usingFallback
                  ? 'No local profiles found.'
                  : error || 'No users found.'}
              </p>
            )}
          </>
        )}
      </div>
    </div>
  );
}

export default SearchUsersPage;