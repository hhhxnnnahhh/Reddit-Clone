
import { useEffect, useState } from 'react';
import './SearchUsersPage.css';

const API_URL =
  import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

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

        const response = await fetch(
          `${API_URL}/search/users?q=${encodeURIComponent(query)}`,
          { signal: controller.signal }
        );

        if (!response.ok) {
          throw new Error('User search request failed.');
        }

        const data = await response.json();
        setUsers(data);
      } catch (err) {
        if (err.name !== 'AbortError') {
          setError('Could not load users. Please try again.');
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
          <p className="no-results">Search for a user by name or username.</p>
        ) : loading ? (
          <p className="no-results">Searching users...</p>
        ) : error ? (
          <p className="no-results">{error}</p>
        ) : users.length > 0 ? (
          users.map((user) => (
            <div className="search-user-card" key={user.id}>
              <div className="user-avatar">
                {user.username.charAt(0).toUpperCase()}
              </div>

              <div className="user-info">
                <h3>{user.displayName}</h3>
                <p className="username">@{user.username}</p>
                <p>{user.bio}</p>
                <p>{user.karma} Karma</p>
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
