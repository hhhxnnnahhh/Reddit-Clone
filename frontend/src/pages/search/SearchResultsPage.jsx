
import { Link, useSearchParams } from 'react-router-dom';
import { getProfiles } from '../../services/profileDirectory';
import CommunityCard from '../../features/communities/CommunityCard';
import { usePosts } from '../../features/posts/usePosts';
import './SearchResultsPage.css';

function SearchResultsPage() {
  // The search text lives in the URL (?q=...), so the navbar search and this box stay in sync
  const [searchParams, setSearchParams] = useSearchParams();
  const searchTerm = searchParams.get('q') || '';

  const query = searchTerm.trim().toLowerCase().replace(/^r\//, '');
  const userQuery = query.replace(/^u\//, '');
  const filteredUsers = getProfiles().filter((user) =>
    user.username.toLowerCase().includes(userQuery) ||
    user.displayName.toLowerCase().includes(userQuery)
  );

  const { communities, account, user } = usePosts();
  const filteredCommunities = communities.filter((community) =>
    community.name.toLowerCase().includes(query) ||
    community.title.toLowerCase().includes(query) ||
    community.description.toLowerCase().includes(query)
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
                    <h3><Link className="hover:underline" to={`/user/${encodeURIComponent(user.username)}`}>{user.displayName}</Link></h3>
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
            <div className="space-y-3">
              {filteredCommunities.length > 0 ? (
                filteredCommunities.map((community) => (
                  <CommunityCard key={community.id} community={community} account={account} user={user} />
                ))
              ) : (
                <p className="no-results">No matching communities found.</p>
              )}
            </div>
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
