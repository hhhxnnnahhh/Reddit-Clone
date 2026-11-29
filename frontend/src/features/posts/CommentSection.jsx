import { Link } from "react-router-dom";
import { createComment } from "../../services/mockCommentService";
import { usePosts } from "./usePosts";
import { useLoginPrompt } from "../auth/LoginPromptContext";
import CommentForm from "./CommentForm";
import CommentThread from "./CommentThread";
import styles from "./CommentSection.module.css";

export default function CommentSection({
  postId,
  currentUser,
  isModerator,
}) {
  const { comments: allComments } = usePosts();
  const requireLogin = useLoginPrompt();
  const comments = allComments.filter((comment) => comment.postId === postId);
  const topLevelComments = comments.filter((comment) => !comment.parentCommentId);
  const commentCount = comments.filter((comment) => !comment.isDeleted).length;

  return (
    <section className={styles.section} aria-label="Comments">
      <h3 className={styles.sectionTitle}>
        {commentCount} Comment{commentCount !== 1 ? "s" : ""}
      </h3>

      {/* New comment form */}
      {currentUser ? (
        <CommentForm
          onSubmit={(content) => createComment(postId, content)}
          placeholder="What are your thoughts?"
          submitLabel="Comment"
        />
      ) : requireLogin ? (
        <button
          type="button"
          onClick={() => requireLogin("Log in or sign up to comment.")}
          className="w-full rounded-lg border border-border bg-surface px-4 py-3 text-left text-sm text-muted hover:bg-surface-hover"
        >
          Log in or sign up to share your thoughts…
        </button>
      ) : (
        <p className={styles.empty}>
          <Link to="/login" className="text-link">
            Log in
          </Link>{" "}
          or{" "}
          <Link to="/register" className="text-link">
            sign up
          </Link>{" "}
          to comment.
        </p>
      )}

      <hr className={styles.divider} />

      {/* Comment tree */}
      {topLevelComments.length === 0 ? (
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
            />
          ))}
        </div>
      )}
    </section>
  );
}
