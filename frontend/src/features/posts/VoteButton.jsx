
import { useState } from "react";
import { useLoginPrompt } from "../auth/LoginPromptContext";
import { usePosts } from "./usePosts";
import { setPostVote } from "../../services/postStore";
import { voteOnLivePost } from "../../services/postApi";

// Upvote icon
const UpIcon = () => (
  <svg
    width="16"
    height="16"
    viewBox="0 0 24 24"
    fill="currentColor"
    aria-hidden="true"
  >
    <path d="M12 4L3 15h6v5h6v-5h6z" />
  </svg>
);

// Downvote icon
const DownIcon = () => (
  <svg
    width="16"
    height="16"
    viewBox="0 0 24 24"
    fill="currentColor"
    aria-hidden="true"
  >
    <path d="M12 20l9-11h-6V4H9v5H3z" />
  </svg>
);

export default function VoteButton({
  postId,
  initialScore = 0,
  initialVote = 0,
  disabled = false,
  fromApi = false,
}) {
  const { user } = usePosts();
  const requireLogin = useLoginPrompt();

  const [vote, setVote] = useState(initialVote);
  const [score, setScore] = useState(initialScore);
  const [loading, setLoading] = useState(false);

  async function handleVote(value) {
    if (disabled || !user) {
      if (requireLogin) {
        requireLogin("Log in or sign up to vote.");
      }
      return;
    }

    if (loading) return;

    const previousVote = vote;
    const previousScore = score;

    // Clicking the same vote again removes it.
    const newVote = vote === value ? 0 : value;

    // Update the UI immediately.
    setVote(newVote);
    setScore(previousScore + newVote - previousVote);
    setLoading(true);

    try {
      const data = fromApi ? await voteOnLivePost(postId, newVote) : setPostVote(user, postId, newVote);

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

  return (
    <div
      className="flex select-none items-center gap-1 rounded-full border border-border bg-surface-hover px-2 py-1"
      aria-label="Vote"
    >
      <button
        type="button"
        className={`flex items-center justify-center rounded-full p-1 transition-colors hover:bg-border disabled:cursor-not-allowed disabled:opacity-50 ${
          vote === 1 ? "text-upvote" : "text-muted"
        }`}
        onClick={() => handleVote(1)}
        disabled={disabled || !user || loading}
        title="Upvote"
        aria-label="Upvote"
        aria-pressed={vote === 1}
      >
        <UpIcon />
      </button>

      <span
        className={`min-w-5 text-center text-xs font-bold ${
          vote === 1
            ? "text-upvote"
            : vote === -1
              ? "text-downvote"
              : "text-text"
        }`}
        aria-live="polite"
      >
        {score}
      </span>

      <button
        type="button"
        className={`flex items-center justify-center rounded-full p-1 transition-colors hover:bg-border disabled:cursor-not-allowed disabled:opacity-50 ${
          vote === -1 ? "text-downvote" : "text-muted"
        }`}
        onClick={() => handleVote(-1)}
        disabled={disabled || !user || loading}
        title="Downvote"
        aria-label="Downvote"
        aria-pressed={vote === -1}
      >
        <DownIcon />
      </button>
    </div>
  );
}
