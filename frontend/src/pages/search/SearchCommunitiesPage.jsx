
import { useState } from 'react';
import CommunityCard from '../../features/communities/CommunityCard';
import { usePosts } from '../../features/posts/usePosts';
import './SearchCommunitiesPage.css';

function SearchCommunitiesPage() {
  const [searchTerm, setSearchTerm] = useState('');

  // Filter communities based on name or description
  const query = searchTerm.trim().toLowerCase().replace(/^r\//, '');
  const { communities, account, user } = usePosts();
  const filteredCommunities = communities.filter((community) =>
    community.name.toLowerCase().includes(query) ||
    community.title.toLowerCase().includes(query) ||
    community.description.toLowerCase().includes(query)
  );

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

      <div className="search-communities-list space-y-3">
        {filteredCommunities.length > 0 ? (
          filteredCommunities.map((community) => (
            <CommunityCard key={community.id} community={community} account={account} user={user} />
          ))
        ) : (
          <p className="no-results">No communities found.</p>
        )}
      </div>
    </div>
  );
}

export default SearchCommunitiesPage;
