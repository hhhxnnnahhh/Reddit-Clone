import { useEffect } from "react";
import api from "../shared/api";
import { Link, useLocation, useNavigate } from "react-router-dom";

import { usePosts } from "../features/posts/usePosts";
import { usePostApi } from "../features/posts/usePostApi";
import { useCommunityRequest } from "../features/communities/useCommunities";
import { livePost } from "../services/postApi";
import VoteButton from "../features/posts/VoteButton";
import CommentSection from "../features/posts/CommentSection";
import AISummary from "../features/posts/AISummary";
import PostActions from "../features/posts/PostActions";
import PostExtras from "../features/posts/PostExtras";

import { communityPath } from "../services/postStore";

// Converts a timestamp into a readable relative time
function timeAgo(dateString) {
  const date = new Date(dateString);

  if (Number.isNaN(date.getTime())) {
    return "";
  }

  const diff = Date.now() - date.getTime();
  const mins = Math.floor(diff / 60000);

  if (mins < 1) return "just now";
  if (mins < 60) return `${mins} min ago`;

  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs} hr ago`;

  const days = Math.floor(hrs / 24);
  return `${days} day${days !== 1 ? "s" : ""} ago`;
}

export default function PostDetailPage({
  postId,
  onBack,
}) {
  const navigate = useNavigate();
  const { state } = useLocation();

  // Get posts and account information from the shared store
  const {
    user,
    account,
    posts,
    comments,
  } = usePosts();

  // Find the selected post
  const localPost = posts.find((item) => item.id === postId);
  const useDatabasePost = /^[a-f0-9]{24}$/i.test(postId);
  const remote = usePostApi(useDatabasePost ? `/posts/${encodeURIComponent(postId)}` : null);
  const storedPost = useDatabasePost ? (remote.data?.post && livePost(remote.data.post)) : localPost;

  // Adapt the stored post to the format used by the detail page
  const post = storedPost
    ? {
        ...storedPost,
        _id: storedPost.id,
        author: {
          _id: storedPost.authorId,
          username: storedPost.authorName,
        },
        community: {
          name: storedPost.community?.replace(/^r\//, ""),
        },
        score: (storedPost.upvotes ?? 0) - (storedPost.downvotes ?? 0),
        userVote: storedPost.userVote ?? 0,
      }
    : null;

  // Find the community associated with this post
  const communityNameSlug = storedPost?.community?.replace(/^r\//, "") || "";
  const liveCommunityReq = useCommunityRequest(
    communityNameSlug ? `/communities/${encodeURIComponent(communityNameSlug)}` : null,
    user?.id
  );
  const community = liveCommunityReq.data;

  // Check whether the current user is a moderator
  const isModerator = Boolean(user && community?.isModerator);

  const viewedPostId = storedPost?.fromApi ? storedPost.id : null;
  const userId = user?.id;
  useEffect(() => {
    if (!userId || !viewedPostId) return;
    api.post('/me/history', { postId: viewedPostId }).catch(console.error);
  }, [userId, viewedPostId]);

  // Handle navigation back
  function handleBack() {
    if (onBack) {
      onBack();
    } else {
      window.history.back();
    }
  }

  // Show an error if the post does not exist
  if (remote.loading) return <p role="status">Loading post…</p>;

  if (!post) {
    return (
      <div className="mt-20 flex flex-col items-center gap-4 text-center">
        <p className="text-base text-red-500">
          {remote.error || "Post not found."}
        </p>

        <button
          type="button"
          className="text-sm text-muted hover:text-primary"
          onClick={handleBack}
        >
          Back
        </button>
      </div>
    );
  }

  // Calculate the current comment count, including replies
  const commentCount = post.fromApi ? post.commentsCount : comments.filter(
    (comment) =>
      comment.postId === post.id && !comment.isDeleted
  ).length;

  return (
    <main className="mx-auto max-w-[740px] px-4 py-5 text-text">

      {/* Back button */}
      <button
        type="button"
        className="mb-3 text-[13px] text-muted hover:text-primary"
        onClick={handleBack}
      >
        Back
      </button>

      {/* Post details */}
      <article className="mb-4 rounded-lg border border-border bg-surface p-4 shadow-sm">
        {post.isRemoved && (
          <p role="alert" className="mb-3 rounded-lg border border-red-500/40 bg-red-500/10 px-3 py-2 text-xs font-semibold text-red-700 dark:text-red-400">
            Removed by moderators{post.removalReason ? `: ${post.removalReason}` : '.'}
          </p>
        )}
        {!post.isRemoved && post.status === "pending" && (
          <p role="status" className="mb-3 rounded-lg border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-xs font-semibold text-amber-700 dark:text-amber-400">
            Pending Moderator Approval — This post is only visible to you and community moderators until approved.
          </p>
        )}

        {/* Post metadata */}
        <div className="mb-2.5 flex flex-wrap items-center gap-1.5 text-xs text-muted">

          {post.community?.name && (
            <Link
              className="font-bold text-text hover:text-primary hover:underline"
              to={communityPath(post.community.name)}
            >
              r/{post.community.name}
            </Link>
          )}

          <span>·</span>

          <span className="inline-flex items-center gap-1">
            Posted by u/{post.author?.username}
            {post.isDistinguished && (
              <span className="rounded bg-green-600/15 px-1.5 py-0.5 text-[10px] font-bold text-green-700 dark:text-green-400">
                MOD
              </span>
            )}
          </span>

          <span>·</span>

          <span>{timeAgo(post.createdAt)}</span>

          {post.flair && (
            <Link className="rounded-md bg-surface-hover px-2 py-1 font-semibold text-text hover:underline"
              to={`/?flair=${encodeURIComponent(post.flair)}`}>{post.flair}</Link>
          )}
          {post.edited && (
            <>
              <span>·</span>
              <span className="italic">edited</span>
            </>
          )}
        </div>

        {/* Post title */}
        <h1 className="mb-3 text-xl font-bold leading-relaxed">
          {post.title}
        </h1>

        {/* Post content */}
        {post.content && (
          <p className="mb-4 whitespace-pre-wrap break-words text-sm leading-relaxed">
            {post.content}
          </p>
        )}

        <PostExtras post={post} user={user} interactive />
        {state?.draftNotice && <p role="status" className="mt-3 text-sm text-muted">{state.draftNotice}</p>}

        {/* Voting, comments and post actions */}
        <div className="mt-3 flex flex-wrap items-center gap-2">

          <VoteButton
            key={post.id}
            postId={post.id}
            initialScore={post.score}
            initialVote={post.userVote}
            disabled={!user}
            fromApi={post.fromApi}
          />

          <button
            type="button"
            className="flex items-center gap-2 rounded-full bg-surface-hover px-3 py-1.5 text-xs font-bold text-muted hover:bg-border hover:text-text"
            onClick={() =>
              document
                .querySelector('[aria-label="Comments"]')
                ?.scrollIntoView({ behavior: "smooth" })
            }
          >
            <span>{commentCount} Comments</span>
          </button>

          <PostActions
            post={storedPost}
            user={user}
            account={account}
            onDelete={() => navigate("/", { replace: true })}
            allowModeration={isModerator}
            onChange={remote.refresh}
          />
          {user && post.fromApi && post.type !== 'repost' && (
            <Link className="rounded-lg px-2.5 py-2 text-sm font-medium hover:bg-surface-hover" to={`/submit?repost=${post.id}`}>Repost</Link>
          )}

        </div>
      </article>

      {/* AI-generated post summary */}
      <AISummary postId={post.id} />

      {/* Comments and nested replies */}
      <CommentSection
        postId={post.id}
        communityName={communityNameSlug}
        isModerator={isModerator}
        isLocked={Boolean(post.isLocked)}
      />

    </main>
  );
}
