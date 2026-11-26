
import { useState } from 'react';
import { mockCommunities } from '../../data/mockCommunities';
import './SearchCommunitiesPage.css';

function SearchCommunitiesPage() {
  const [searchTerm, setSearchTerm] = useState('');

  // Filter communities based on name or description
  const filteredCommunities = mockCommunities.filter((community) =>
    community.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    community.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
    community.description.toLowerCase().includes(searchTerm.toLowerCase())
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

      <div className="search-communities-list">
        {filteredCommunities.length > 0 ? (
          filteredCommunities.map((community) => (
            <div className="community-card" key={community.id}>
              <div className="community-avatar">
                r/
              </div>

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
