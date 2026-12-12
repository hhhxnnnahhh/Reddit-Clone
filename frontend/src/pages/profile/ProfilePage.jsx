
import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';

import api from '../../shared/api';
import { useAuth } from '../../features/auth/AuthContext';
import PostCard from '../../features/posts/PostCard';
import { usePosts } from '../../features/posts/usePosts';
import { usePostApi } from '../../features/posts/usePostApi';
import { livePost } from '../../services/postApi';
import PostHistory from '../../features/posts/PostHistory';

import { communityPath } from '../../services/postStore';
import { useKarma } from '../../shared/karma';
import TrophyCase from '../../features/trophies/TrophyCase';

import './ProfilePage.css';

function ProfilePage() {
  const { username } = useParams();
  const { user: signedInUser } = useAuth();

  // Keep local data for existing private activity tabs.
  const {
    posts: localPosts,
    account,
  } = usePosts();

  const [activeTab, setActiveTab] = useState('Overview');
  const [profile, setProfile] = useState(null);
  const [userPosts, setUserPosts] = useState([]);
  const [userComments, setUserComments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const myKarma = useKarma();

  const isOwnProfile =
    signedInUser?.username?.toLowerCase() === username?.toLowerCase();

  // Keep the latest backend-powered voting requests.
  const upvotedRequest = usePostApi(
    isOwnProfile && activeTab === 'Upvoted' ? '/me/upvoted' : null
  );

  const downvotedRequest = usePostApi(
    isOwnProfile && activeTab === 'Downvoted' ? '/me/downvoted' : null
  );

  // Load the profile, posts, and comments from MongoDB.
  useEffect(() => {
    const controller = new AbortController();

    async function loadProfile() {
      try {
        setLoading(true);
        setError('');

        const encodedUsername = encodeURIComponent(username);

        const [profileResponse, postsResponse, commentsResponse] =
          await Promise.all([
            api.get(`/users/${encodedUsername}`, {
              signal: controller.signal,
            }),
            api.get(`/users/${encodedUsername}/posts`, {
              signal: controller.signal,
            }),
            api.get(`/users/${encodedUsername}/comments`, {
              signal: controller.signal,
            }),
          ]);

        setProfile(profileResponse.data);

        const fetchedPosts = Array.isArray(postsResponse.data)
          ? postsResponse.data
          : [];

        setUserPosts(
          fetchedPosts.map((post) => ({
            ...post,
            authorName:
              post.authorName ||
              post.author?.username ||
              post.author?.displayName ||
              username,
            fromApi: true,
          }))
        );

        setUserComments(
          Array.isArray(commentsResponse.data)
            ? commentsResponse.data
            : []
        );
      } catch (err) {
        if (!controller.signal.aborted) {
          setError(
            err.response?.status === 404
              ? 'User not found.'
              : 'Could not load this profile. Please try again.'
          );
          setProfile(null);
          setUserPosts([]);
          setUserComments([]);
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    if (username) {
      loadProfile();
    }

    return () => controller.abort();
  }, [username]);

  if (loading) {
    return (
      <div className="profile-page">
        <p>Loading profile...</p>
      </div>
    );
  }

  if (error || !profile) {
    return (
      <div className="profile-page">
        <h1>User not found</h1>
        <p>{error || `There is no user called u/${username}.`}</p>
      </div>
    );
  }

  const user = {
    ...profile,
    avatar: profile.avatar || profile.avatarUrl || '',
  };

  const karma = isOwnProfile
    ? myKarma
    : {
        postKarma: 0,
        commentKarma: 0,
        total: user.karma ?? 0,
      };

  const tabs = [
    'Overview',
    'Posts',
    'Comments',
    ...(isOwnProfile
      ? ['Saved', 'Hidden', 'Upvoted', 'Downvoted', 'History']
      : []),
  ];

  const visibleTab = tabs.includes(activeTab)
    ? activeTab
    : 'Overview';

  // Saved and Hidden still use existing local account data.
  const savedPosts = localPosts.filter(
    ({ id }) => account.saved.includes(id)
  );

  const hiddenPosts = localPosts.filter(
    ({ id }) => account.hidden.includes(id)
  );

  // Upvoted and Downvoted use the backend.
  const upvotedPosts = (upvotedRequest.data?.posts ?? []).map(livePost);
  const downvotedPosts = (downvotedRequest.data?.posts ?? []).map(livePost);

  function renderProfileComment(comment) {
    const parentPost =
      comment.post ||
      localPosts.find((post) => post.id === comment.postId);

    const postId = comment.postId || parentPost?.id;

    const postUrl = postId
      ? `/post/${encodeURIComponent(postId)}`
      : null;

    const community =
      parentPost?.community ||
      (parentPost?.communityName
        ? `r/${parentPost.communityName}`
        : '');

    const communityName = community.replace(/^r\//, '');

    return (
      <article
        className="profile-post"
        key={comment._id || comment.id}
      >
        <div className="mb-1 flex flex-wrap items-center gap-x-2 text-sm text-muted">
          {community && (
            <Link
              to={communityPath(communityName)}
              className="font-semibold hover:underline"
            >
              {community.startsWith('r/') ? community : `r/${community}`}
            </Link>
          )}

          {comment.createdAt && (
            <time dateTime={comment.createdAt}>
              {new Date(comment.createdAt).toLocaleDateString()}
            </time>
          )}
        </div>

        <p className="mb-2 wrap-break-word">
          <span className="mr-1.5 text-sm text-muted">
            Commented on
          </span>

          {postUrl ? (
            <Link
              to={postUrl}
              className="font-semibold text-link underline underline-offset-2"
            >
              {parentPost?.title || 'a post'}
            </Link>
          ) : (
            <span className="text-sm text-muted">
              an unavailable post
            </span>
          )}
        </p>

        <p className="m-0 whitespace-pre-wrap wrap-break-word">
          {comment.content || comment.body}
        </p>
      </article>
    );
  }

  function renderPosts(postsToShow, onChange) {
    return postsToShow.length > 0 ? (
      postsToShow.map((post) => (
        <PostCard
          key={post.id}
          post={post}
          user={signedInUser}
          account={account}
          onChange={onChange}
        />
      ))
    ) : (
      <p>No posts yet.</p>
    );
  }

  function renderComments() {
    return userComments.length > 0 ? (
      userComments.map(renderProfileComment)
    ) : (
      <p>No comments yet.</p>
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
          <h1>{user.displayName || user.username}</h1>

          <p className="profile-username">
            u/{user.username}
          </p>

          <p className="profile-bio">
            {user.bio}
          </p>

          <div className="profile-stats">
            <span>
              <strong>{karma.total.toLocaleString()}</strong>{' '}
              Karma
            </span>

            {isOwnProfile && (
              <>
                <span>
                  <strong>{karma.postKarma.toLocaleString()}</strong>{' '}
                  Post karma
                </span>

                <span>
                  <strong>{karma.commentKarma.toLocaleString()}</strong>{' '}
                  Comment karma
                </span>
              </>
            )}

            {user.cakeDay && (
              <span>Cake day: {user.cakeDay}</span>
            )}
          </div>
        </div>
      </div>

      {/* Trophy Case */}
      {isOwnProfile && <TrophyCase />}

      {/* Navigation Tabs */}
      <div className="profile-tabs">
        {tabs.map((tab) => (
          <button
            key={tab}
            className={
              visibleTab === tab
                ? 'profile-tab active'
                : 'profile-tab'
            }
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
                <div className="empty-state-icon">✦</div>
                <h2>No posts or comments yet</h2>
                <p>
                  Posts and comments from this user will appear here.
                </p>
              </div>
            ) : (
              <>
                {userPosts.length > 0 && (
                  <>
                    <h3>Posts</h3>
                    {renderPosts(userPosts)}
                  </>
                )}

                {userComments.length > 0 && (
                  <>
                    <h3>Comments</h3>
                    {userComments.map(renderProfileComment)}
                  </>
                )}
              </>
            )}
          </div>
        )}

        {visibleTab === 'Posts' && renderPosts(userPosts)}

        {visibleTab === 'Comments' && renderComments()}

        {visibleTab === 'Saved' && renderPosts(savedPosts)}

        {visibleTab === 'Hidden' && renderPosts(hiddenPosts)}

        {visibleTab === 'Upvoted' && (
          <div>
            {upvotedRequest.loading && (
              <p role="status">Loading upvoted posts...</p>
            )}
            {upvotedRequest.error && (
              <p role="alert">{upvotedRequest.error}</p>
            )}
            {!upvotedRequest.loading && !upvotedRequest.error &&
              renderPosts(upvotedPosts, upvotedRequest.refresh)}
          </div>
        )}

        {visibleTab === 'Downvoted' && (
          <div>
            {downvotedRequest.loading && (
              <p role="status">Loading downvoted posts...</p>
            )}
            {downvotedRequest.error && (
              <p role="alert">{downvotedRequest.error}</p>
            )}
            {!downvotedRequest.loading && !downvotedRequest.error &&
              renderPosts(downvotedPosts, downvotedRequest.refresh)}
          </div>
        )}

        {visibleTab === 'History' && (
          <PostHistory key={signedInUser?.id} />
        )}
      </div>
    </div>
  );
}

export default ProfilePage;
