
import { useState, useEffect } from "react";

// Temporary mock service for frontend testing
import {
  getCommentsByPost,
  createComment,
} from "../../services/mockCommentService";

// import {
//   getCommentsByPost,
//   createComment,
// } from "../../services/CommentService";

import CommentForm from "./CommentForm";
import CommentThread from "./CommentThread";
import styles from "./CommentSection.module.css";

export default function CommentSection({
  postId,
  currentUser,
  isModerator,
  onCommentCountChange,
}) {
  // Flat list of all comments.
  // CommentThread builds the nested tree from this list.
  const [comments, setComments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Fetch comments whenever the selected post changes
  useEffect(() => {
    if (!postId) {
      setComments([]);
      setLoading(false);
      return;
    }

    let cancelled = false;

    async function fetchComments() {
      setLoading(true);
      setError("");

      try {
        const data = await getCommentsByPost(postId);

        if (!cancelled) {
          setComments(data);
          onCommentCountChange?.(data.length);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err.message || "Failed to load comments.");
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    fetchComments();

    return () => {
      cancelled = true;
    };
  }, [postId]);

  // Notify PostDetailPage whenever the comment count changes
  useEffect(() => {
    onCommentCountChange?.(comments.length);
  }, [comments.length]);

  // Create a new top-level comment
  async function handleNewComment(content) {
    try {
      const newComment = await createComment(postId, content, null);
      setComments((prev) => [newComment, ...prev]);
      setError("");
    } catch (err) {
      setError(err.message || "Failed to create comment.");
    }
  }

  // Add a newly created reply
  function handleReplyCreated(newComment) {
    setComments((prev) => [...prev, newComment]);
  }

  // Update an edited comment
  function handleCommentUpdated(updated) {
    setComments((prev) =>
      prev.map((comment) =>
        comment._id === updated._id ? updated : comment
      )
    );
  }

  // Soft-delete a comment
  function handleCommentDeleted(commentId) {
    setComments((prev) =>
      prev.map((comment) =>
        comment._id === commentId
          ? { ...comment, isDeleted: true }
          : comment
      )
    );
  }

  // Only top-level comments are rendered here.
  // Replies are rendered recursively inside CommentThread.
  const topLevelComments = comments.filter(
    (comment) => !comment.parentCommentId
  );

  return (
    <section className={styles.section} aria-label="Comments">
      <h3 className={styles.sectionTitle}>
        {comments.length} Comment{comments.length !== 1 ? "s" : ""}
      </h3>

      {/* New comment form */}
      {currentUser ? (
        <CommentForm
          onSubmit={handleNewComment}
          placeholder="What are your thoughts?"
          submitLabel="Comment"
        />
      ) : (
        <p className={styles.empty}>
          <a href="/login" style={{ color: "#ff4500" }}>
            Log in
          </a>{" "}
          or{" "}
          <a href="/register" style={{ color: "#ff4500" }}>
            sign up
          </a>{" "}
          to comment.
        </p>
      )}

      <hr className={styles.divider} />

      {/* Comment tree */}
      {loading ? (
        <div className={styles.loadingSpinner}>
          <div className={styles.spinner} />
          Loading comments…
        </div>
      ) : error ? (
        <p className={styles.empty} style={{ color: "#ff585b" }}>
          {error}
        </p>
      ) : topLevelComments.length === 0 ? (
        <p className={styles.empty}>
          No comments yet. Be the first to share your thoughts!
        </p>
      ) : (
        <div className={styles.commentList} role="list">
          {topLevelComments.map((comment) => (
            <CommentThread
              key={comment._id}
              comment={comment}
              currentUser={currentUser}
              isModerator={isModerator}
              allComments={comments}
              postId={postId}
              onReplyCreated={handleReplyCreated}
              onCommentUpdated={handleCommentUpdated}
              onCommentDeleted={handleCommentDeleted}
            />
          ))}
        </div>
      )}
    </section>
  );
}
