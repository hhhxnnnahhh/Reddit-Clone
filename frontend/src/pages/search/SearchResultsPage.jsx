
import { useSearchParams } from 'react-router-dom';
import { mockUsers } from '../../data/mockUsers';
import { mockCommunities } from '../../data/mockCommunities';
import './SearchResultsPage.css';

function SearchResultsPage() {
  // The search text lives in the URL (?q=...), so the navbar search and this box stay in sync
  const [searchParams, setSearchParams] = useSearchParams();
  const searchTerm = searchParams.get('q') || '';

  const filteredUsers = mockUsers.filter((user) =>
    user.username.toLowerCase().includes(searchTerm.toLowerCase()) ||
    user.displayName.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const filteredCommunities = mockCommunities.filter((community) =>
    community.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    community.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
    community.description.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="search-results-page">
      <div className="search-results-header">
        <h1>Search Results</h1>
        <p>Find users and communities.</p>
      </div>

      <input
        type="text"
        placeholder="Search everything..."
        value={searchTerm}
        onChange={(e) => setSearchParams({ q: e.target.value }, { replace: true })}
        className="results-search-input"
      />

      {searchTerm.trim() !== '' ? (
        <>
          <section className="results-section">
            <h2>Users</h2>

            {filteredUsers.length > 0 ? (
              filteredUsers.map((user) => (
                <div className="result-card" key={user.id}>
                  <div className="result-avatar">
                    {user.username.charAt(0).toUpperCase()}
                  </div>

                  <div>
                    <h3>{user.displayName}</h3>
                    <p>@{user.username}</p>
                    <p>{user.bio}</p>
                  </div>
                </div>
              ))
            ) : (
              <p className="no-results">No matching users found.</p>
            )}
          </section>

          <section className="results-section">
            <h2>Communities</h2>

            {filteredCommunities.length > 0 ? (
              filteredCommunities.map((community) => (
                <div className="result-card" key={community.id}>
                  <div className="result-avatar">
                    r/
                  </div>

                  <div>
                    <h3>r/{community.name}</h3>
                    <p>{community.title}</p>
                    <p>{community.description}</p>
                    <p>{community.members.toLocaleString()} members</p>
                  </div>
                </div>
              ))
            ) : (
              <p className="no-results">
                No matching communities found.
              </p>
            )}
          </section>
        </>
      ) : (
        <p className="no-results">
          Enter something in the search bar to see results.
        </p>
      )}
    </div>
  );
}

export default SearchResultsPage;
