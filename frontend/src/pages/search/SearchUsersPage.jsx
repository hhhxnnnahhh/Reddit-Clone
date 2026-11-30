import { useState } from 'react';
import { Link } from 'react-router-dom';
import { getProfiles } from '../../services/profileDirectory';
import './SearchUsersPage.css';

function SearchUsersPage() {
  const [searchTerm, setSearchTerm] = useState('');

  // Filter users based on username or display name
  const filteredUsers = getProfiles().filter((user) =>
    user.username.toLowerCase().includes(searchTerm.toLowerCase()) ||
    user.displayName.toLowerCase().includes(searchTerm.toLowerCase())
  );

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
        {filteredUsers.length > 0 ? (
          filteredUsers.map((user) => (
            <div className="search-user-card" key={user.id}>
              <div className="user-avatar">
                {user.username.charAt(0).toUpperCase()}
              </div>

              <div className="user-info">
                <h3><Link className="hover:underline" to={`/user/${encodeURIComponent(user.username)}`}>{user.displayName}</Link></h3>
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
