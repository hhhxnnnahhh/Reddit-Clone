import { Link, useSearchParams } from 'react-router-dom';
import { getProfiles } from '../../services/profileDirectory';
import CommunityCard from '../../features/communities/CommunityCard';
import { usePosts } from '../../features/posts/usePosts';
import { matchCommunities, useCommunityApi, useCommunityRequest } from '../../features/communities/useCommunities';
import './SearchResultsPage.css';

export default function SearchResultsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const searchTerm = searchParams.get('q') || '';
  const query = searchTerm.trim();
  const { communities, posts, account, user } = usePosts();
  const path = query ? `/search?q=${encodeURIComponent(query)}` : null;
  const { data, loading, error } = useCommunityRequest(path, user?.id);
  const localTerm = query.toLowerCase().replace(/^u\//, '');
  const localUsers = localTerm ? getProfiles().filter((profile) =>
    [profile.username, profile.displayName].some((text) => text?.toLowerCase().includes(localTerm))
  ) : [];
  const localPosts = localTerm ? posts.filter((post) =>
    [post.title, post.content, post.community].some((text) => text?.toLowerCase().includes(localTerm))
  ) : [];
  const results = useCommunityApi
    ? data ?? { users: [], communities: [], posts: [] }
    : { users: localUsers, communities: matchCommunities(communities, query), posts: localPosts };

  return (
    <div className="search-results-page">
      <div className="search-results-header">
        <h1>Search Results</h1>
        <p>Find users, communities, and posts.</p>
      </div>
      <input type="search" aria-label="Search users, communities, and posts"
        placeholder="Search everything..." value={searchTerm}
        onChange={(event) => setSearchParams({ q: event.target.value }, { replace: true })}
        className="results-search-input" />

      {!query && <p className="no-results">Enter something in the search bar to see results.</p>}
      {loading && <p role="status" className="no-results">Searching...</p>}
      {error && <p role="alert" className="no-results">{error}</p>}
      {query && !loading && !error && (
        <>
          <section className="results-section">
            <h2>Users</h2>
            {results.users.map((profile) => (
              <div className="result-card" key={profile.id}>
                <div className="result-avatar">{profile.username.charAt(0).toUpperCase()}</div>
                <div>
                  <h3><Link to={`/user/${encodeURIComponent(profile.username)}`}>{profile.displayName}</Link></h3>
                  <p>@{profile.username}</p>
                  <p>{profile.bio}</p>
                </div>
              </div>
            ))}
            {!results.users.length && <p className="no-results">No matching users found.</p>}
          </section>

          <section className="results-section">
            <h2>Communities</h2>
            {results.communities.map((community) => (
              <CommunityCard key={community.id} community={community} account={account} user={user} />
            ))}
            {!results.communities.length && <p className="no-results">No matching communities found.</p>}
          </section>

          <section className="results-section">
            <h2>Posts</h2>
            {results.posts.map((post) => (
              <div className="result-card" key={post.id}>
                <div className="result-avatar">↗</div>
                <div>
                  <h3>{post.title}</h3>
                  <p>{post.community}</p>
                  <p>{post.content}</p>
                  <p>{post.upvotes} upvotes · {post.commentsCount} comments</p>
                </div>
              </div>
            ))}
            {!results.posts.length && <p className="no-results">No matching posts found.</p>}
          </section>
        </>
      )}
    </div>
  );
}
