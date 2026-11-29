
import { useState } from 'react'

export default function CommentForm({
  onSubmit,
  onCancel,
  initialValue = '',
  placeholder = 'What are your thoughts?',
  submitLabel = 'Comment',
}) {
  const [text, setText] = useState(initialValue)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  async function handleSubmit(e) {
    e.preventDefault()

    const trimmed = text.trim()
    if (!trimmed) return

    setLoading(true)
    setError('')

    try {
      await onSubmit(trimmed)
      setText('')
    } catch (err) {
      setError(err.message || 'Something went wrong. Try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <form
      className="mb-4 flex flex-col gap-2"
      onSubmit={handleSubmit}
    >
      {!onCancel && (
        <label className="text-xs text-muted">
          Comment as <strong className="text-text">you</strong>
        </label>
      )}

      <textarea
        className="box-border min-h-20 w-full resize-y rounded-md border border-border bg-surface px-3 py-2.5 font-[inherit] text-sm text-text outline-none transition-colors placeholder:text-muted/70 focus:border-primary focus:ring-2 focus:ring-primary/10 disabled:cursor-not-allowed disabled:opacity-60"
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder={placeholder}
        rows={4}
        disabled={loading}
        aria-label="Comment text"
      />

      {error && (
        <span className="text-xs text-red-500" role="alert">
          {error}
        </span>
      )}

      <div className="flex justify-end gap-2">
        {onCancel && (
          <button
            type="button"
            className="rounded-full border border-border bg-surface px-4 py-1.5 text-xs font-bold text-text transition-colors hover:bg-surface-hover disabled:cursor-not-allowed disabled:opacity-50"
            onClick={onCancel}
            disabled={loading}
          >
            Cancel
          </button>
        )}

        <button
          type="submit"
          className="rounded-full border-none bg-primary px-4 py-1.5 text-xs font-bold text-white transition-colors hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-50"
          disabled={loading || !text.trim()}
        >
          {loading ? 'Submitting…' : submitLabel}
        </button>
      </div>
    </form>
  )
}
