import { useState } from 'react';
import { useParams } from 'react-router-dom';
import { mockUsers } from '../../data/mockUsers';
import { mockPosts } from '../../data/mockPosts';
import { mockComments } from '../../data/mockComments';
import {
  mockSavedPosts,
  mockHiddenPosts,
  mockUpvotedPosts,
  mockDownvotedPosts,
  mockHistory,
} from '../../data/mockUserActivity';
import './ProfilePage.css';
import { usePosts } from '../../features/posts/usePosts';
import { postAccountId } from '../../services/postStore';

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

  const {
  user: signedInUser,
  posts: storedPosts,
  account,
  } = usePosts();

  const user = findUser(username);

  const isOwnProfile =
    signedInUser?.username?.toLowerCase() === username?.toLowerCase();

  const [activeTab, setActiveTab] = useState('Overview');

  if (!user) {
    return (
      <div className="profile-page">
        <h1>User not found</h1>
        <p>There is no user called u/{username}.</p>
      </div>
    );
  }

  const tabs = [
    'Overview',
    'Posts',
    'Comments',
    'Saved',
    'Hidden',
    'Upvoted',
    'Downvoted',
    'History',
  ];

  const userPosts = isOwnProfile
  ? storedPosts.filter(
      (post) => post.authorId === postAccountId(signedInUser)
    )
  : mockPosts.filter((post) => post.authorId === user.id);
  const userComments = mockComments.filter(
    (comment) => comment.authorId === user.id
  );

  const savedPosts = isOwnProfile
  ? storedPosts.filter((post) => account.saved.includes(post.id))
  : mockPosts.filter((post) =>
      mockSavedPosts.some(
        (item) => item.userId === user.id && item.postId === post.id
      )
    );

  const hiddenPosts = isOwnProfile
  ? storedPosts.filter((post) => account.hidden.includes(post.id))
  : mockPosts.filter((post) =>
      mockHiddenPosts.some(
        (item) => item.userId === user.id && item.postId === post.id
      )
    );

  const upvotedPosts = isOwnProfile
  ? storedPosts.filter((post) => account.votes[post.id] === 1)
  : mockPosts.filter((post) =>
      mockUpvotedPosts.some(
        (item) => item.userId === user.id && item.postId === post.id
      )
    );

  const downvotedPosts = isOwnProfile
  ? storedPosts.filter((post) => account.votes[post.id] === -1)
  : mockPosts.filter((post) =>
      mockDownvotedPosts.some(
        (item) => item.userId === user.id && item.postId === post.id
      )
    );
  const historyPosts = mockHistory
    .filter((item) => item.userId === user.id)
    .map((item) => ({
      ...mockPosts.find((post) => post.id === item.postId),
      viewedAt: item.viewedAt,
    }))
    .filter((post) => post.id);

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
              <strong>{user.karma}</strong> Karma
            </span>
            <span>Cake day: {user.cakeDay}</span>
          </div>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="profile-tabs">
        {tabs.map((tab) => (
          <button
            key={tab}
            className={activeTab === tab ? 'profile-tab active' : 'profile-tab'}
            onClick={() => setActiveTab(tab)}
          >
            {tab}
          </button>
        ))}
      </div>

      {/* Tab Content */}
      <div className="profile-content">
        {activeTab === 'Overview' && (
          <div>
            <h2>Overview</h2>

            <h3>Posts</h3>
            {userPosts.length > 0 ? (
              userPosts.map((post) => (
                <div className="profile-post" key={post.id}>
                  <p className="post-community">{post.community}</p>
                  <h3>{post.title}</h3>
                  <p>{post.content}</p>
                  <div className="post-stats">
                    <span>⬆ {post.upvotes} Upvotes</span>
                    <span>💬 {post.commentsCount} Comments</span>
                  </div>
                </div>
              ))
            ) : (
              <p>No posts yet.</p>
            )}

            <h3>Comments</h3>
            {userComments.length > 0 ? (
              userComments.map((comment) => (
                <div className="profile-post" key={comment.id}>
                  <p>{comment.content}</p>
                </div>
              ))
            ) : (
              <p>No comments yet.</p>
            )}
          </div>
        )}

        {activeTab === 'Posts' && (
          <div>
            <h2>Posts</h2>
            {userPosts.length > 0 ? (
              userPosts.map((post) => (
                <div className="profile-post" key={post.id}>
                  <p className="post-community">{post.community}</p>
                  <h3>{post.title}</h3>
                  <p>{post.content}</p>
                  <div className="post-stats">
                    <span>⬆ {post.upvotes} Upvotes</span>
                    <span>💬 {post.commentsCount} Comments</span>
                  </div>
                </div>
              ))
            ) : (
              <p>No posts yet.</p>
            )}
          </div>
        )}

        {activeTab === 'Comments' && (
          <div>
            <h2>Comments</h2>
            {userComments.length > 0 ? (
              userComments.map((comment) => (
                <div className="profile-post" key={comment.id}>
                  <p>{comment.content}</p>
                </div>
              ))
            ) : (
              <p>No comments yet.</p>
            )}
          </div>
        )}

        {/* Saved Tab */}
        {activeTab === 'Saved' && (
          <div>
            <h2>Saved</h2>
            {savedPosts.length > 0 ? (
              savedPosts.map((post) => (
                <div className="profile-post" key={post.id}>
                  <p className="post-community">{post.community}</p>
                  <h3>{post.title}</h3>
                  <p>{post.content}</p>
                </div>
              ))
            ) : (
              <p>No saved posts yet.</p>
            )}
          </div>
        )}

        {/* Hidden Tab */}
        {activeTab === 'Hidden' && (
          <div>
            <h2>Hidden</h2>
            {hiddenPosts.length > 0 ? (
              hiddenPosts.map((post) => (
                <div className="profile-post" key={post.id}>
                  <p className="post-community">{post.community}</p>
                  <h3>{post.title}</h3>
                  <p>{post.content}</p>
                </div>
              ))
            ) : (
              <p>No hidden posts.</p>
            )}
          </div>
        )}

        {/* Upvoted Tab */}
        {activeTab === 'Upvoted' && (
          <div>
            <h2>Upvoted</h2>
            {upvotedPosts.length > 0 ? (
              upvotedPosts.map((post) => (
                <div className="profile-post" key={post.id}>
                  <p className="post-community">{post.community}</p>
                  <h3>{post.title}</h3>
                  <p>{post.content}</p>
                </div>
              ))
            ) : (
              <p>No upvoted posts yet.</p>
            )}
          </div>
        )}

        {/* Downvoted Tab */}
        {activeTab === 'Downvoted' && (
          <div>
            <h2>Downvoted</h2>
            {downvotedPosts.length > 0 ? (
              downvotedPosts.map((post) => (
                <div className="profile-post" key={post.id}>
                  <p className="post-community">{post.community}</p>
                  <h3>{post.title}</h3>
                  <p>{post.content}</p>
                </div>
              ))
            ) : (
              <p>No downvoted posts yet.</p>
            )}
          </div>
        )}

        {/* History Tab */}
        {activeTab === 'History' && (
          <div>
            <h2>History</h2>
            {historyPosts.length > 0 ? (
              historyPosts.map((post) => (
                <div className="profile-post" key={post.id}>
                  <p className="post-community">{post.community}</p>
                  <h3>{post.title}</h3>
                  <p>{post.content}</p>
                  <p className="post-community">Viewed on: {post.viewedAt}</p>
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