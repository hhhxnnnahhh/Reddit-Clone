
import { useState } from "react";

import { usePosts } from "./usePosts";
import { setPostVote } from "../../services/postStore";

import styles from "./VoteButton.module.css";

// Upvote icon
const UpIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
    <path d="M12 4L3 15h6v5h6v-5h6z" />
  </svg>
);

// Downvote icon
const DownIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
    <path d="M12 20l9-11h-6V4H9v5H3z" />
  </svg>
);

export default function VoteButton({
  postId,
  initialScore = 0,
  initialVote = 0,
  disabled = false,
}) {
  const { user } = usePosts();
  const [vote, setVote] = useState(initialVote);
  const [score, setScore] = useState(initialScore);
  const [loading, setLoading] = useState(false);

  async function handleVote(value) {
  if (disabled || loading || !user) return;

  const previousVote = vote;
  const previousScore = score;

  const newVote = vote === value ? 0 : value;

  setVote(newVote);
  setScore(previousScore + newVote - previousVote);
  setLoading(true);

  try {
    const data = setPostVote(user, postId, newVote);

    setScore(data.score);
    setVote(data.userVote);
  } catch (err) {
    setVote(previousVote);
    setScore(previousScore);
    console.error("Vote failed:", err.message);
  } finally {
    setLoading(false);
  }
}

  const scoreClass = [
    styles.score,
    vote === 1 ? styles.upvoted : "",
    vote === -1 ? styles.downvoted : "",
  ].join(" ");

  return (
    <div className={styles.voteContainer} aria-label="Vote">
      <button
        className={`${styles.voteBtn} ${vote === 1 ? styles.upvoted : ""}`}
        onClick={() => handleVote(1)}
        disabled={disabled || loading}
        title="Upvote"
        aria-label="Upvote"
        aria-pressed={vote === 1}
      >
        <UpIcon />
      </button>

      <span className={scoreClass} aria-live="polite">
        {score}
      </span>

      <button
        className={`${styles.voteBtn} ${vote === -1 ? styles.downvoted : ""}`}
        onClick={() => handleVote(-1)}
        disabled={disabled || loading}
        title="Downvote"
        aria-label="Downvote"
        aria-pressed={vote === -1}
      >
        <DownIcon />
      </button>
    </div>
  );
}
