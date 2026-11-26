// this component can be reused for new top-level comment, reply to a comment, and editing a comment.

import { useState } from "react";
import styles from "./CommentForm.module.css";

export default function CommentForm({
  onSubmit,  // — async function called when the user submits
  onCancel,  // function executed when the user clicks Cancel
  initialValue = "",  // pre-filled text (for edit mode)
  placeholder = "What are your thoughts?",  // hint displayed inside the textarea
  submitLabel = "Comment",  // button label (default "Comment")
}) {
  const [text, setText] = useState(initialValue);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e) {
    e.preventDefault();
    const trimmed = text.trim();
    if (!trimmed) return;

    setLoading(true);
    setError("");
    try {
      await onSubmit(trimmed);
      setText("");
    } catch (err) {
      setError(err.message || "Something went wrong. Try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form className={styles.formWrapper} onSubmit={handleSubmit}>
      {!onCancel && (
        <label className={styles.label}>
          Comment as <strong>you</strong>
        </label>
      )}
      <textarea
        className={styles.textarea}
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder={placeholder}
        rows={4}
        disabled={loading}
        aria-label="Comment text"
      />
      {error && <span className={styles.error}>{error}</span>}
      <div className={styles.actions}>
        {onCancel && (
          <button
            type="button"
            className={styles.cancelBtn}
            onClick={onCancel}
            disabled={loading}
          >
            Cancel
          </button>
        )}
        <button
          type="submit"
          className={styles.submitBtn}
          disabled={loading || !text.trim()}
        >
          {loading ? "Submitting…" : submitLabel}
        </button>
      </div>
    </form>
  );
}
