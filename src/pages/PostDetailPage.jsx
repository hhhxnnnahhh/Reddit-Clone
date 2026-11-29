
import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import PostActions from "../features/posts/PostActions";
import { usePosts } from "../features/posts/usePosts";
import { communityPath, recordPostView } from "../services/postStore";

// Temporary mock service for frontend testing
import { getPostById } from "../services/mockPostService";

// import { getPostById } from "../services/PostService";

import VoteButton from "../features/posts/VoteButton";
import CommentSection from "../features/posts/CommentSection";
import AISummary from "../features/posts/AISummary";
import { LoginPromptProvider } from "../features/auth/LoginPrompt";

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

function PostDetailContent({
  postId,
  currentUser = null,
  onBack,
}) {
  const navigate = useNavigate();
  const { user, account, posts } = usePosts();
  // Post data
  const [post, setPost] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Fetch post whenever postId changes
  useEffect(() => {
    if (!postId) {
      setPost(null);
      setError("No post was selected.");
      setLoading(false);
      return;
    }

    let cancelled = false;

    async function fetchPost() {
      setLoading(true);
      setError("");
      setPost(null);

      try {
        const data = await getPostById(postId);

        if (cancelled) return;

        setPost(data);
      } catch (err) {
        if (!cancelled) {
          setError(err.message || "Failed to load post.");
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    fetchPost();

    return () => {
      cancelled = true;
    };
  }, [postId]);

  const viewedPostId = post?.id;

  useEffect(() => {
    if (!user || !viewedPostId) return;
    try {
      recordPostView(user, viewedPostId);
    } catch (error) {
      console.error("Could not record the post view:", error);
    }
  }, [user, viewedPostId]);

  const isModerator = Boolean(currentUser) && post?.community?.moderatorId === currentUser._id;

  const activePost = posts.find(({ id }) => id === postId);

  // Handle navigation back
  function handleBack() {
    if (onBack) {
      onBack();
    } else {
      window.history.back();
    }
  }

  // Loading screen
  if (loading) {
    return (
      <div className={styles.loadingWrapper}>
        <div className={styles.spinner} />
        Loading post…
      </div>
    );
  }

  // Error screen
  if (error || !post || !activePost) {
    return (
      <div className={styles.errorBox}>
        <p>⚠️ {error || "Post not found."}</p>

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
          {post.community && (
            <Link className={styles.communityLink} to={communityPath(post.community.name)}>
              r/{post.community.name}
            </Link>
          )}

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
            💬 {activePost.commentsCount} Comments
          </button>
          <PostActions post={post} user={user} account={account} onDelete={() => navigate("/", { replace: true })} />
        </div>
      </article>

      {/* AI-generated post summary */}
      <AISummary postId={post._id} />

      {/* Comments and nested replies */}
      <CommentSection
        postId={post._id}
        currentUser={currentUser}
        isModerator={isModerator}
      />
    </main>
  );
}

// Wrap the page so any action can ask a logged-out visitor to log in or sign up
export default function PostDetailPage(props) {
  return (
    <LoginPromptProvider>
      <PostDetailContent {...props} />
    </LoginPromptProvider>
  );
}
