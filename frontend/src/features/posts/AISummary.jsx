
import { useState } from 'react'

// Temporary mock service for frontend testing
import { summarizePost } from '../../services/mockPostService'
// import { summarizePost } from '../../services/postService'

export default function AISummary({ postId }) {
  const [expanded, setExpanded] = useState(false)
  const [summary, setSummary] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  async function fetchSummary() {
    setLoading(true)
    setError('')
    setExpanded(true)

    try {
      const data = await summarizePost(postId)
      setSummary(data.summary)
    } catch (err) {
      setError(err.message || 'Failed to generate summary.')
    } finally {
      setLoading(false)
    }
  }

  async function handleRefresh() {
    setSummary(null)
    await fetchSummary()
  }

  function handleHeaderClick() {
    if (summary) {
      setExpanded((v) => !v)
    }
  }

  return (
    <div
      className="mb-4 overflow-hidden rounded-lg border border-border bg-surface shadow-sm"
      role="region"
      aria-label="AI Summary"
    >
      {/* Header */}
      <div
        className="flex cursor-pointer select-none items-center justify-between px-4 py-3 transition-colors hover:bg-surface-hover"
        onClick={handleHeaderClick}
      >
        <div className="flex items-center gap-2">
          <span className="text-lg" aria-hidden="true">
            ✨
          </span>

          <span className="text-sm font-bold text-text">
            AI Summary
          </span>

          <span className="rounded bg-[#f0eaff] px-1.5 py-0.5 text-[10px] font-bold text-[#7040d9] dark:bg-[#35265a] dark:text-[#c4a8ff]">
            BETA
          </span>
        </div>

        {!summary && !loading && (
          <button
            type="button"
            className="whitespace-nowrap rounded-full border-none bg-[#7c4dff] px-3.5 py-1.5 text-xs font-bold text-white transition-colors hover:bg-[#6a3de8] disabled:cursor-not-allowed disabled:opacity-60"
            onClick={(e) => {
              e.stopPropagation()
              fetchSummary()
            }}
            disabled={loading}
            aria-label="Summarize this post"
          >
            Summarize
          </button>
        )}

        {summary && !loading && (
          <span className="text-base text-muted" aria-hidden="true">
            {expanded ? '▲' : '▼'}
          </span>
        )}
      </div>

      {/* Summary body */}
      {expanded && (
        <div className="flex flex-col gap-2.5 px-4 pb-4">
          {/* Loading */}
          {loading && (
            <div
              className="flex flex-col gap-2 py-1"
              aria-busy="true"
              aria-label="Generating summary…"
            >
              {[95, 80, 88, 70].map((width, index) => (
                <div
                  key={index}
                  className="h-3 animate-pulse rounded bg-surface-hover"
                  style={{ width: `${width}%` }}
                />
              ))}
            </div>
          )}

          {/* Error */}
          {error && !loading && (
            <p className="flex flex-wrap items-center gap-2 text-[13px] text-red-500">
              ⚠️ {error}

              <button
                type="button"
                className="border-none bg-transparent p-0 text-xs font-bold text-red-500 hover:underline"
                onClick={fetchSummary}
              >
                Retry
              </button>
            </p>
          )}

          {/* Summary text */}
          {summary && !loading && (
            <>
              <p className="whitespace-pre-wrap text-sm leading-relaxed text-text">
                {summary}
              </p>

              <div className="flex items-center gap-1.5 text-[11px] text-muted">
                <span>Local extractive summary</span>
                <span>·</span>

                <button
                  type="button"
                  className="border-none bg-transparent p-0 text-[11px] font-bold text-[#7040d9] hover:underline dark:text-[#c4a8ff]"
                  onClick={handleRefresh}
                >
                  Regenerate
                </button>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  )
}
