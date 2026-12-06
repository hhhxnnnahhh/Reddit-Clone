
import { useState } from "react";
import { usePosts } from "../features/posts/usePosts";

import VoteButton from "../features/posts/VoteButton";
import CommentSection from "../features/posts/CommentSection";
import AISummary from "../features/posts/AISummary";

import styles from "./PostDetailsPage.module.css";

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
  currentUser = null,
  onBack,
}) {
  // Get posts from the same store used by the post editor
  const { posts } = usePosts();

  const storedPost = posts.find((item) => item.id === postId);

  // Adapt the stored post to the format used by this page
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
        score: storedPost.upvotes ?? 0,
        commentCount: storedPost.commentsCount ?? 0,
        userVote: storedPost.userVote ?? 0,
      }
    : null;

  const [updatedCommentCount, setUpdatedCommentCount] = useState(null);

  // Determine whether the current user is a community moderator
  const moderatorId =
    typeof post?.community?.moderator === "object"
      ? post.community.moderator?._id
      : post?.community?.moderator;

  const isModerator =
    Boolean(currentUser) &&
    moderatorId === currentUser._id;

  function handleCommentCountChange(count) {
    setUpdatedCommentCount(count);
  }

  // Handle navigation back
  function handleBack() {
    if (onBack) {
      onBack();
    } else {
      window.history.back();
    }
  }

  // Show an error if the post does not exist
  if (!post) {
    return (
      <div className={styles.errorBox}>
        <p>⚠️ Post not found.</p>

        <button
          className={styles.backBtn}
          onClick={handleBack}
        >
          ← Go back
        </button>
      </div>
    );
  }

  return (
    <main className={styles.page}>
      <button
        className={styles.backBtn}
        onClick={handleBack}
      >
        ← Back
      </button>

      {/* Post details */}
      <article className={styles.card}>
        <div className={styles.postMeta}>
          <span className={styles.communityLink}>
            r/{post.community?.name}
          </span>

          <span>•</span>

          <span>
            Posted by u/{post.author?.username}
          </span>

          <span>•</span>
          <span>{timeAgo(post.createdAt)}</span>

          {post.edited && (
            <>
              <span>•</span>
              <span style={{ fontStyle: "italic" }}>
                edited
              </span>
            </>
          )}
        </div>

        <h1 className={styles.postTitle}>
          {post.title}
        </h1>

        {post.content && (
          <p className={styles.postBody}>
            {post.content}
          </p>
        )}

        {/* Voting and comment count */}
        <div className={styles.actionBar}>
          <VoteButton
            key={post._id}
            postId={post._id}
            initialScore={post.score ?? 0}
            initialVote={post.userVote ?? 0}
            disabled={!currentUser}
          />

          <button
            className={styles.actionBtn}
            onClick={() =>
              document
                .querySelector('[aria-label="Comments"]')
                ?.scrollIntoView({ behavior: "smooth" })
            }
          >
            💬 {updatedCommentCount ?? post.commentCount ?? 0} Comments
          </button>
        </div>
      </article>

      {/* AI-generated post summary */}
      <AISummary postId={post._id} />

      {/* Comments and nested replies */}
      <CommentSection
        postId={post._id}
        currentUser={currentUser}
        isModerator={isModerator}
        onCommentCountChange={handleCommentCountChange}
      />
    </main>
  );
}
