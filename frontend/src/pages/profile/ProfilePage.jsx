import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';

import { findProfile } from '../../services/profileDirectory';
import PostCard from '../../features/posts/PostCard';
import { usePosts } from '../../features/posts/usePosts';
import { usePostApi } from '../../features/posts/usePostApi';
import { livePost } from '../../services/postApi';
import PostHistory from '../../features/posts/PostHistory';

import {
  communityPath,
  postAccountId,
} from '../../services/postStore';

import { useKarma } from '../../shared/karma';
import TrophyCase from '../../features/trophies/TrophyCase';

import './ProfilePage.css';

function ProfilePage() {
  const { username } = useParams();


  const {
    posts,
    comments,
    account,
    user: signedInUser,
  } = usePosts();

  const [activeTab, setActiveTab] = useState('Overview');
  // My karma, counted by the backend from the database
  const myKarma = useKarma();
  const ownProfile = signedInUser?.username.toLowerCase() === username.toLowerCase();
  const upvotedRequest = usePostApi(
    ownProfile && activeTab === 'Upvoted' ? '/me/upvoted' : null
  );
  const downvotedRequest = usePostApi(
    ownProfile && activeTab === 'Downvoted' ? '/me/downvoted' : null
  );
  const user = ownProfile
    ? { ...signedInUser, id: postAccountId(signedInUser) }
    : findProfile(username);

  if (!user) {
    return (
      <div className="profile-page">
        <h1>User not found</h1>
        <p>There is no user called u/{username}.</p>
      </div>
    );
  }

  // Check whether the profile belongs to the logged-in user
  const isOwnProfile = user.id === postAccountId(signedInUser);

  // Use the database karma on my own profile
  const karma = isOwnProfile
    ? myKarma
    : {
        postKarma: 0,
        commentKarma: 0,
        total: user.karma,
      };

  // Private activity tabs are only available on your own profile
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

  // Get this user's posts and comments
  const userPosts = posts.filter(
    (post) => post.authorId === user.id
  );

  const userComments = comments.filter(
    (comment) =>
      !comment.isDeleted &&
      comment.author?._id === user.id
  );

  // Get private activity belonging to the signed-in user
  const savedPosts = posts.filter(
    ({ id }) => account.saved.includes(id)
  );

  const hiddenPosts = posts.filter(
    ({ id }) => account.hidden.includes(id)
  );

  const upvotedPosts = (upvotedRequest.data?.posts ?? []).map(livePost);
  const downvotedPosts = (downvotedRequest.data?.posts ?? []).map(livePost);

  // Display a comment together with the post it belongs to
  function renderProfileComment(comment) {
    const parentPost = posts.find(
      (post) => post.id === comment.postId
    );

    const postUrl = parentPost
      ? `/post/${encodeURIComponent(parentPost.id)}`
      : null;

    return (
      <article className="profile-post" key={comment._id}>
        <div className="mb-1 flex flex-wrap items-center gap-x-2 text-sm text-muted">
          {parentPost?.community && (
            <Link
              to={communityPath(
                parentPost.community.replace(/^r\//, '')
              )}
              className="font-semibold hover:underline"
            >
              {parentPost.community}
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
              {parentPost.title}
            </Link>
          ) : (
            <span className="text-sm text-muted">
              an unavailable post
            </span>
          )}
        </p>

        {postUrl ? (
          <Link
            to={postUrl}
            className="block rounded-md p-1 -m-1 hover:bg-surface-hover transition-colors"
          >
            <p className="m-0 whitespace-pre-wrap wrap-break-word">
              {comment.content}
            </p>
          </Link>
        ) : (
          <p className="m-0 whitespace-pre-wrap wrap-break-word">
            {comment.content}
          </p>
        )}
      </article>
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

          <p className="profile-username">
            u/{user.username}
          </p>

          <p className="profile-bio">
            {user.bio}
          </p>

          <div className="profile-stats">
            <span>
              <strong>
                {karma.total.toLocaleString()}
              </strong>{' '}
              Karma
            </span>

            {isOwnProfile && (
              <>
                <span>
                  <strong>
                    {karma.postKarma.toLocaleString()}
                  </strong>{' '}
                  Post karma
                </span>

                <span>
                  <strong>
                    {karma.commentKarma.toLocaleString()}
                  </strong>{' '}
                  Comment karma
                </span>
              </>
            )}

            <span>Cake day: {user.cakeDay}</span>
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

        {/* Overview */}
        {visibleTab === 'Overview' && (
          <div>
            {userPosts.length === 0 &&
            userComments.length === 0 ? (
              <div className="profile-empty-state">
                <div className="empty-state-icon">âœ¦</div>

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

        {/* Posts */}
        {visibleTab === 'Posts' && (
          <div>
            {userPosts.length > 0 ? (
              userPosts.map((post) => (
                <PostCard
                  key={post.id}
                  post={post}
                  user={signedInUser}
                  account={account}
                />
              ))
            ) : (
              <p>No posts yet.</p>
            )}
          </div>
        )}

        {/* Comments */}
        {visibleTab === 'Comments' && (
          <div>
            {userComments.length > 0 ? (
              userComments.map((comment) =>
                renderProfileComment(comment)
              )
            ) : (
              <p>No comments yet.</p>
            )}
          </div>
        )}

        {/* Saved */}
        {visibleTab === 'Saved' && (
          <div>
            {savedPosts.length > 0 ? (
              savedPosts.map((post) => (
                <PostCard
                  key={post.id}
                  post={post}
                  user={signedInUser}
                  account={account}
                />
              ))
            ) : (
              <p>No saved posts yet.</p>
            )}
          </div>
        )}

        {/* Hidden */}
        {visibleTab === 'Hidden' && (
          <div>
            {hiddenPosts.length > 0 ? (
              hiddenPosts.map((post) => (
                <PostCard
                  key={post.id}
                  post={post}
                  user={signedInUser}
                  account={account}
                />
              ))
            ) : (
              <p>No hidden posts.</p>
            )}
          </div>
        )}

        {/* Upvoted */}
        {visibleTab === 'Upvoted' && (
          <div>
            {upvotedRequest.loading && <p role="status">Loading upvoted posts...</p>}
            {upvotedRequest.error && <p role="alert">{upvotedRequest.error}</p>}
            {!upvotedRequest.loading && !upvotedRequest.error && (
              upvotedPosts.length > 0 ? (
                upvotedPosts.map((post) => (
                  <PostCard
                    key={post.id}
                    post={post}
                    user={signedInUser}
                    account={account}
                    onChange={upvotedRequest.refresh}
                  />
                ))
              ) : (
                <p>No upvoted posts yet.</p>
              )
            )}
          </div>
        )}

        {/* Downvoted */}
        {visibleTab === 'Downvoted' && (
          <div>
            {downvotedRequest.loading && <p role="status">Loading downvoted posts...</p>}
            {downvotedRequest.error && <p role="alert">{downvotedRequest.error}</p>}
            {!downvotedRequest.loading && !downvotedRequest.error && (
              downvotedPosts.length > 0 ? (
                downvotedPosts.map((post) => (
                  <PostCard
                    key={post.id}
                    post={post}
                    user={signedInUser}
                    account={account}
                    onChange={downvotedRequest.refresh}
                  />
                ))
              ) : (
                <p>No downvoted posts yet.</p>
              )
            )}
          </div>
        )}

        {visibleTab === 'History' && <PostHistory key={signedInUser.id} />}

      </div>
    </div>
  );
}

export default ProfilePage;
