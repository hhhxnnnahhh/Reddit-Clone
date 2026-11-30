import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { mockUsers } from '../../data/mockUsers';
import PostCard from '../../features/posts/PostCard';
import { usePosts } from '../../features/posts/usePosts';
import { clearPostHistory, postAccountId } from '../../services/postStore';
import { calculateKarma } from '../../shared/karma';
import TrophyCase from '../../features/trophies/TrophyCase';
import './ProfilePage.css';

// Find the user from the URL: first in the mock data, then the logged-in user
function findUser(username) {
  const mockUser = mockUsers.find(
    (u) => u.username.toLowerCase() === username.toLowerCase()
  );
  if (mockUser) return mockUser;

  try {
    const savedUser = JSON.parse(localStorage.getItem('user'));
    if (savedUser && savedUser.username.toLowerCase() === username.toLowerCase()) {
      return {
        id: `me-${savedUser.id}`,
        username: savedUser.username,
        displayName: savedUser.displayName || savedUser.username,
        avatar: savedUser.avatarUrl || '',
        bio: savedUser.bio || 'No bio yet.',
        karma: 0,
        cakeDay: 'Just joined',
      };
    }
  } catch {
    return null;
  }
  return null;
}

function ProfilePage() {
  const { username } = useParams();
  const user = findUser(username);
  const { posts, comments, account, user: signedInUser } = usePosts();
  const [activeTab, setActiveTab] = useState('Overview');
  const [historyError, setHistoryError] = useState('');

  if (!user) {
    return (
      <div className="profile-page">
        <h1>User not found</h1>
        <p>There is no user called u/{username}.</p>
      </div>
    );
  }

  const isOwnProfile = user.id === postAccountId(signedInUser);
  const karma = isOwnProfile
    ? calculateKarma(posts, comments, user.id)
    : { postKarma: 0, commentKarma: 0, total: user.karma };
  const tabs = [
    'Overview',
    'Posts',
    'Comments',
    ...(isOwnProfile ? ['Saved', 'Hidden', 'Upvoted', 'Downvoted', 'History'] : []),
  ];

  const visibleTab = tabs.includes(activeTab) ? activeTab : 'Overview';

  const userPosts = posts.filter((post) => post.authorId === user.id);
  const userComments = comments.filter(
    (comment) => !comment.isDeleted && comment.author._id === user.id
  );

  const savedPosts = posts.filter(({ id }) => account.saved.includes(id));
  const hiddenPosts = posts.filter(({ id }) => account.hidden.includes(id));

  const upvotedPosts = posts.filter(({ id }) => account.votes[id] === 1);
  const downvotedPosts = posts.filter(({ id }) => account.votes[id] === -1);
  const historyPosts = account.history.flatMap(({ id, viewedAt }) => {
    const post = posts.find((item) => item.id === id);
    return post ? [{ ...post, viewedAt }] : [];
  });

  function handleClearHistory() {
    setHistoryError('');
    try {
      clearPostHistory(signedInUser);
    } catch (error) {
      setHistoryError(error.message);
    }
  }

  function renderProfileComment(comment) {
    const parentPost = posts.find((p) => p.id === comment.postId);
    const postUrl = parentPost ? `/post/${encodeURIComponent(parentPost.id)}` : null;

    return (
      <div className="profile-post" key={comment._id}>
        <div className="post-community mb-2 flex flex-wrap items-center gap-1.5 text-xs">
          {parentPost ? (
            <>
              <Link
                to={`/community/${encodeURIComponent(parentPost.community.replace(/^r\//, ''))}`}
                className="font-bold hover:underline"
              >
                {parentPost.community}
              </Link>
              <span>•</span>
              <span>Commented on</span>
              <Link
                to={postUrl}
                className="font-semibold text-[var(--primary,#ff4500)] hover:underline"
              >
                "{parentPost.title}"
              </Link>
            </>
          ) : (
            <span>Commented on an unavailable post</span>
          )}
          {comment.createdAt && (
            <>
              <span>•</span>
              <span>{new Date(comment.createdAt).toLocaleDateString()}</span>
            </>
          )}
        </div>

        {postUrl ? (
          <Link to={postUrl} className="block rounded-md p-1 -m-1 hover:bg-surface-hover transition-colors">
            <p className="post-content m-0">{comment.content}</p>
          </Link>
        ) : (
          <p className="post-content m-0">{comment.content}</p>
        )}
      </div>
    );
  }

  return (
    <div className="profile-page">
      {/* Profile Header */}
      <div className="profile-header">
        <div className="profile-avatar">
          {user.avatar ? (
            <img src={user.avatar} alt={user.username} />
          ) : (
            user.username.charAt(0).toUpperCase()
          )}
        </div>

        <div className="profile-info">
          <h1>{user.displayName}</h1>
          <p className="profile-username">u/{user.username}</p>
          <p className="profile-bio">{user.bio}</p>

          <div className="profile-stats">
            <span>
              <strong>{karma.total.toLocaleString()}</strong> Karma
            </span>
            {isOwnProfile && (
              <>
                <span>
                  <strong>{karma.postKarma.toLocaleString()}</strong> Post karma
                </span>
                <span>
                  <strong>{karma.commentKarma.toLocaleString()}</strong> Comment karma
                </span>
              </>
            )}
            <span>Cake day: {user.cakeDay}</span>
          </div>
        </div>
      </div>

      {isOwnProfile && <TrophyCase />}

      {/* Navigation Tabs */}
      <div className="profile-tabs">
        {tabs.map((tab) => (
          <button
            key={tab}
            className={visibleTab === tab ? 'profile-tab active' : 'profile-tab'}
            onClick={() => setActiveTab(tab)}
          >
            {tab}
          </button>
        ))}
      </div>

      {/* Tab Content */}
      <div className="profile-content [&_article]:mb-3">
        {visibleTab === 'Overview' && (
          <div>
            {userPosts.length === 0 && userComments.length === 0 ? (
              <div className="profile-empty-state">
                <div className="empty-state-icon">☻</div>
                <h2>You don't have any posts yet</h2>
                <p>
                  Once you post to a community, it'll show up here.
                  If you'd rather hide your posts, update your settings.
                </p>
              </div>
            ) : (
              <>
                {userPosts.length > 0 && (
                  <>
                    <h3>Posts</h3>
                    {userPosts.map((post) => (
                      <PostCard
                        key={post.id}
                        post={post}
                        user={signedInUser}
                        account={account}
                      />
                    ))}
                  </>
                )}

                {userComments.length > 0 && (
                  <>
                    <h3>Comments</h3>
                    {userComments.map((comment) =>
                      renderProfileComment(comment)
                    )}
                  </>
                )}
              </>
            )}
          </div>
        )}

        {visibleTab === 'Posts' && (
          <div>
            {userPosts.length > 0 ? (
              userPosts.map((post) => (
                <PostCard key={post.id} post={post} user={signedInUser} account={account} />
              ))
            ) : (
              <p>No posts yet.</p>
            )}
          </div>
        )}

        {visibleTab === 'Comments' && (
          <div>
            {userComments.length > 0 ? (
              userComments.map((comment) => renderProfileComment(comment))
            ) : (
              <p>No comments yet.</p>
            )}
          </div>
        )}

        {/* Saved Tab */}
        {visibleTab === 'Saved' && (
          <div>
            {savedPosts.length > 0 ? (
              savedPosts.map((post) => (
                <PostCard key={post.id} post={post} user={signedInUser} account={account} />
              ))
            ) : (
              <p>No saved posts yet.</p>
            )}
          </div>
        )}

        {/* Hidden Tab */}
        {visibleTab === 'Hidden' && (
          <div>
            {hiddenPosts.length > 0 ? (
              hiddenPosts.map((post) => (
                <PostCard key={post.id} post={post} user={signedInUser} account={account} />
              ))
            ) : (
              <p>No hidden posts.</p>
            )}
          </div>
        )}

        {/* Upvoted Tab */}
        {visibleTab === 'Upvoted' && (
          <div>
            {upvotedPosts.length > 0 ? (
              upvotedPosts.map((post) => (
                <PostCard key={post.id} post={post} user={signedInUser} account={account} />
              ))
            ) : (
              <p>No upvoted posts yet.</p>
            )}
          </div>
        )}

        {/* Downvoted Tab */}
        {visibleTab === 'Downvoted' && (
          <div>
            {downvotedPosts.length > 0 ? (
              downvotedPosts.map((post) => (
                <PostCard key={post.id} post={post} user={signedInUser} account={account} />
              ))
            ) : (
              <p>No downvoted posts yet.</p>
            )}
          </div>
        )}

        {/* History Tab */}
        {visibleTab === 'History' && (
          <div>
            {historyPosts.length > 0 && (
              <button
                type="button"
                onClick={handleClearHistory}
                className="mb-3 rounded-lg border border-border px-3 py-2 text-sm hover:bg-surface-hover"
              >
                Clear History
              </button>
            )}

            {historyError && <p role="alert">{historyError}</p>}

            {historyPosts.length > 0 ? (
              historyPosts.map((post) => (
                <div key={post.id}>
                  <PostCard post={post} user={signedInUser} account={account} />
                  <p className="post-community">
                    Viewed on: {new Date(post.viewedAt).toLocaleString()}
                  </p>
                </div>
              ))
            ) : (
              <p>No viewing history yet.</p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export default ProfilePage;