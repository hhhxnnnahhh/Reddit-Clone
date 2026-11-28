import { useState } from "react";
import { summarizePost } from "../../services/mockPostService";
import styles from "./AISummary.module.css";

export default function AISummary({ postId }) {
  const [expanded, setExpanded] = useState(false);
  const [summary, setSummary] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleClick() {
    if (summary) {
      setExpanded(!expanded);
      return;
    }
    setExpanded(true);
    setLoading(true);
    setError("");
    try {
      const result = await summarizePost(postId);
      setSummary(result.summary);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className={styles.container} aria-label="AI Summary">
      <div className={styles.header}>
        <div>
          <span className={styles.title}>AI Summary</span>
          <p className="text-xs text-muted">Local extractive summary</p>
        </div>
        <button type="button" className={styles.summarizeBtn} onClick={handleClick} aria-expanded={expanded} disabled={loading}>
          {loading ? "Summarizing…" : summary ? expanded ? "Hide summary" : "Show summary" : error ? "Retry" : "Summarize"}
        </button>
      </div>
      {expanded && (
        <div className={styles.body} aria-live="polite">
          {error && <p role="alert" className={styles.error}>{error}</p>}
          {summary && <p className={styles.summaryText}>{summary}</p>}
        </div>
      )}
    </section>
  );
}
