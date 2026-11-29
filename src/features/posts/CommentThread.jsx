// Tree-building: instead of making separate API calls per reply level,
// we pass the full flat list down and filter client-side.

import { useState } from "react";

// Temporary mock service for frontend testing
import {
  createComment,
  editComment,
  deleteComment,
} from "../../services/mockCommentService";

// import { createComment, editComment, deleteComment } from "../../services/commentService";
import CommentForm from "./CommentForm";
import { useLoginPrompt } from "../auth/LoginPromptContext";
import styles from "./CommentThread.module.css";

function timeAgo(dateString) {
  const diff = Date.now() - new Date(dateString).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins} min ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs} hr ago`;
  const days = Math.floor(hrs / 24);
  if (days < 30) return `${days} day${days > 1 ? "s" : ""} ago`;
  return new Date(dateString).toLocaleDateString();
}

export default function CommentThread({
  comment,
  currentUser,
  isModerator,
  allComments,
  postId,
}) {
  const [showReplyForm, setShowReplyForm] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [error, setError] = useState("");
  const requireLogin = useLoginPrompt();

  const isOwner = currentUser && currentUser._id === comment.author?._id;
  const canDelete = isOwner || isModerator;
  const canEdit = isOwner;

  const children = allComments.filter(
    (c) => c.parentCommentId === comment._id
  );

  async function handleReply(content) {
    await createComment(postId, content, comment._id);
    setShowReplyForm(false);
  }

  async function handleEdit(content) {
    await editComment(postId, comment._id, content);
    setIsEditing(false);
  }

  async function handleDelete() {
    if (!window.confirm("Delete this comment?")) return;
    try {
      await deleteComment(postId, comment._id);
    } catch (error) {
      setError(error.message);
    }
  }

  if (comment.isDeleted) {
    return (
      <div className={styles.comment}>
        <p className={styles.deletedText}>[deleted]</p>
        {children.length > 0 && (
          <div className={styles.children}>
            {children.map((child) => (
              <CommentThread
                key={child._id}
                comment={child}
                currentUser={currentUser}
                isModerator={isModerator}
                allComments={allComments}
                postId={postId}
              />
            ))}
          </div>
        )}
      </div>
    );
  }

  const initials = (comment.author?.username?.[0] || "?").toUpperCase();

  return (
    <div className={styles.comment}>
      <div className={styles.commentHeader}>
        <div className={styles.avatar}>{initials}</div>
        <span className={styles.author}>u/{comment.author?.username || "[deleted]"}</span>
        {isModerator && comment.author?._id === currentUser?._id && (
          <span className={styles.modBadge}>MOD</span>
        )}
        <span className={styles.meta}>• {timeAgo(comment.createdAt)}</span>
        {comment.edited && (
          <span className={styles.editedTag}>(edited)</span>
        )}
      </div>

      {isEditing ? (
        <CommentForm
          initialValue={comment.content}
          onSubmit={handleEdit}
          onCancel={() => setIsEditing(false)}
          submitLabel="Save"
          placeholder="Edit your comment…"
        />
      ) : (
        <p className={styles.body}>{comment.content}</p>
      )}

      {!isEditing && (
        <div className={styles.actions}>
          {(currentUser || requireLogin) && (
            <button
              className={styles.actionBtn}
              onClick={() =>
                currentUser
                  ? setShowReplyForm((v) => !v)
                  : requireLogin("Log in or sign up to reply.")
              }
            >
              💬 Reply
            </button>
          )}
          {canEdit && (
            <button
              className={styles.actionBtn}
              onClick={() => setIsEditing(true)}
            >
              ✏️ Edit
            </button>
          )}
          {canDelete && (
            <button
              className={`${styles.actionBtn} ${styles.danger}`}
              onClick={handleDelete}
            >
              🗑️ {isModerator && !isOwner ? "Remove" : "Delete"}
            </button>
          )}
          {children.length > 0 && (
            <button
              className={styles.collapseToggle}
              onClick={() => setCollapsed((v) => !v)}
            >
              {collapsed ? `▶ ${children.length} repl${children.length > 1 ? "ies" : "y"}` : "▼ Collapse"}
            </button>
          )}
        </div>
      )}

      {error && <p role="alert">{error}</p>}

      {showReplyForm && (
        <CommentForm
          onSubmit={handleReply}
          onCancel={() => setShowReplyForm(false)}
          placeholder={`Reply to u/${comment.author?.username}…`}
          submitLabel="Reply"
        />
      )}

      {!collapsed && children.length > 0 && (
        <div className={styles.children}>
          {children.map((child) => (
            <CommentThread
              key={child._id}
              comment={child}
              currentUser={currentUser}
              isModerator={isModerator}
              allComments={allComments}
              postId={postId}
            />
          ))}
        </div>
      )}
    </div>
  );
}
