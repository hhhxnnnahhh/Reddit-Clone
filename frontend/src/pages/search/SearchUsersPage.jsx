
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../../shared/api';
import './SearchUsersPage.css';

function SearchUsersPage() {
  const [searchTerm, setSearchTerm] = useState('');
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const query = searchTerm.trim();

    if (!query) {
      setUsers([]);
      setError('');
      setLoading(false);
      return;
    }

    const controller = new AbortController();

    async function searchUsers() {
      try {
        setLoading(true);
        setError('');

        const response = await api.get('/search/users', {
          params: { q: query },
          signal: controller.signal,
        });

        setUsers(
          Array.isArray(response.data) ? response.data : []
        );
      } catch (err) {
        if (!controller.signal.aborted) {
          setUsers([]);
          setError('User search is currently unavailable.');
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
        ) : error ? (
          <p className="no-results">{error}</p>
        ) : users.length > 0 ? (
          users.map((user) => (
            <div
              className="search-user-card"
              key={user.id || user._id || user.username}
            >
              <div className="user-avatar">
                {user.avatar || user.avatarUrl ? (
                  <img
                    src={user.avatar || user.avatarUrl}
                    alt={user.username}
                  />
                ) : (
                  user.username.charAt(0).toUpperCase()
                )}
              </div>

              <div className="user-info">
                <h3>
                  <Link
                    className="hover:underline"
                    to={`/user/${encodeURIComponent(user.username)}`}
                  >
                    {user.displayName || user.username}
                  </Link>
                </h3>

                <p className="username">@{user.username}</p>
                <p>{user.bio}</p>
                <p>{user.karma ?? 0} Karma</p>
              </div>
            </div>
          ))
        ) : (
          <p className="no-results">No users found.</p>
        )}
      </div>
    </div>
  );
}

export default SearchUsersPage;
