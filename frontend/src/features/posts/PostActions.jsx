import { useContext, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Ban,
  Bookmark,
  Check,
  CheckCircle2,
  Eye,
  EyeOff,
  Flag,
  Lock,
  Pencil,
  Pin,
  RotateCcw,
  Shield,
  Trash2,
  Unlock,
  X,
} from 'lucide-react'
import { useLoginPrompt } from '../auth/LoginPromptContext'
import { PostPreferenceContext } from './PostPreferenceContext'
import api from '../../shared/api'
import { deletePost, postAccountId, toggleHiddenPost, toggleSavedPost } from '../../services/postStore'
import {
  deleteLivePost,
  postApiError,
  removeCommunityPost,
  restoreCommunityPost,
  setLivePreference,
} from '../../services/postApi'

const actionClass = 'inline-flex min-h-8 items-center gap-1.5 rounded-lg px-2.5 text-xs font-semibold hover:bg-surface-hover transition-colors'
const modBtnBase = 'inline-flex min-h-8 items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold transition-colors disabled:opacity-50'

const REPORT_REASONS = [
  'Spam',
  'Harassment',
  'Rule Violation',
  'Misinformation',
  'Inappropriate Content',
]

export default function PostActions({ post, user, account, onDelete, allowModeration, postFlairs = [], onChange }) {
  const [error, setError] = useState('')
  const [feedback, setFeedback] = useState(null) // { message, modTabLink? }
  const [busy, setBusy] = useState(false)
  const [reportOpen, setReportOpen] = useState(false)
  const [reportReason, setReportReason] = useState('Spam')
  const [reportDetails, setReportDetails] = useState('')

  const requireLogin = useLoginPrompt()
  const showPreferenceNotice = useContext(PostPreferenceContext)
  const saved = post.fromApi ? post.saved : account.saved.includes(post.id)
  const hidden = post.fromApi ? post.hidden : account.hidden.includes(post.id)
  const ownPost = Boolean(user && post.authorId === (post.fromApi ? user.id : postAccountId(user)))
  const VisibilityIcon = hidden ? Eye : EyeOff
  const removeAsModerator = allowModeration && !ownPost && !post.isRemoved
  const restoreAsModerator = Boolean(post.fromApi && allowModeration && post.isRemoved)
  const communityName = post.communityName || post.community?.replace(/^r\//, '')
  const modBase = communityName ? `/communities/${encodeURIComponent(communityName)}/mod` : null
  const modDashboardUrl = communityName ? `/r/${encodeURIComponent(communityName)}/mod` : null

  async function run(action, done = onChange, successInfo = null) {
    setError('')
    setFeedback(null)
    setBusy(true)
    try {
      await action()
      if (successInfo) setFeedback(successInfo)
      done?.()
    } catch (err) {
      setError(postApiError(err))
    } finally {
      setBusy(false)
    }
  }

  function handleDelete() {
    if (!window.confirm(removeAsModerator ? 'Remove this post from the community?' : 'Delete this post?')) return
    run(() => {
      if (post.fromApi) {
        return removeAsModerator && communityName
          ? removeCommunityPost(communityName, post.id)
          : deleteLivePost(post.id)
      }
      return deletePost(user, post.id, removeAsModerator)
    }, onDelete ?? onChange, { message: 'Post deleted.' })
  }

  function handleRestore() {
    if (!communityName) return
    run(() => restoreCommunityPost(communityName, post.id), onChange, { message: 'Post restored.' })
  }

  function handleModQueueAction(action) {
    if (!modBase) return
    const messages = {
      approve: { message: post.isRemoved ? 'Post approved & restored to feed.' : 'Post approved.', modTab: 'unmoderated' },
      remove: { message: 'Post removed. View it in Removed / Spam.', modTab: 'removed' },
      spam: { message: 'Post marked as Spam. View it in Removed / Spam.', modTab: 'removed' },
      lock: { message: 'Comments locked on this post.' },
      unlock: { message: 'Comments unlocked on this post.' },
    }
    run(
      () => api.post(`${modBase}/queue/action`, {
        items: [{ targetType: 'post', targetId: post.id }],
        action,
      }),
      onChange,
      messages[action] || { message: 'Moderation action completed.' },
    )
  }

  function handlePostControl(patch, successMessage) {
    if (!modBase) return
    run(
      () => api.patch(`${modBase}/posts/${encodeURIComponent(post.id)}/controls`, patch),
      onChange,
      { message: successMessage },
    )
  }

  function submitReport(e) {
    e.preventDefault()
    if (!reportReason.trim()) return
    run(
      async () => {
        await api.post('/reports', {
          targetType: 'post',
          targetId: post.id,
          reason: reportReason.trim(),
          details: reportDetails.trim(),
        })
        setReportOpen(false)
        setReportDetails('')
      },
      onChange,
      { message: 'Report submitted! Added to the Reported queue.', modTab: 'reported' },
    )
  }

  function changePreference(kind, value, toggleLocal) {
    const messages = {
      saved: value ? 'Post saved' : 'Post unsaved',
      hidden: value ? 'Post hidden' : 'Post unhidden',
    }
    run(() => post.fromApi ? setLivePreference(post.id, kind, value) : toggleLocal(user, post.id), () => {
      showPreferenceNotice?.({ message: messages[kind], postId: post.id, title: post.title, userId: user.id })
      onChange?.()
    })
  }

  if (!user) {
    if (!requireLogin) {
      return <Link className={actionClass} to="/login">Log in to save or hide</Link>
    }

    return (
      <div className="flex flex-wrap gap-1">
        <button type="button" className={actionClass} onClick={() => requireLogin('Log in or sign up to save this post.')}>
          <Bookmark size={16} />
          Save
        </button>
        <button type="button" className={actionClass} onClick={() => requireLogin('Log in or sign up to hide this post.')}>
          <EyeOff size={16} />
          Hide
        </button>
      </div>
    )
  }

  return (
    <div className="w-full">
      <div className="flex flex-wrap items-center gap-1.5">
        <button type="button" className={actionClass} disabled={busy} onClick={() => changePreference('saved', !saved, toggleSavedPost)}>
          <Bookmark size={15} fill={saved ? 'currentColor' : 'none'} />
          {saved ? 'Unsave' : 'Save'}
        </button>
        <button type="button" className={actionClass} disabled={busy} onClick={() => changePreference('hidden', !hidden, toggleHiddenPost)}>
          <VisibilityIcon size={15} />
          {hidden ? 'Unhide' : 'Hide'}
        </button>
        {ownPost && !post.isRemoved && (
          <Link className={actionClass} to={`/post/${post.id}/edit`}>
            <Pencil size={15} /> Edit
          </Link>
        )}
        {ownPost && !post.isRemoved && (
          <button
            type="button"
            className="inline-flex min-h-8 items-center gap-1.5 rounded-lg border border-red-500/30 bg-red-500/10 px-2.5 text-xs font-semibold text-red-600 hover:bg-red-500/20 dark:text-red-400"
            disabled={busy}
            onClick={handleDelete}
          >
            <Trash2 size={15} /> Delete
          </button>
        )}
        {post.fromApi && (
          <button
            type="button"
            className="inline-flex min-h-8 items-center gap-1.5 rounded-lg border border-rose-500/30 bg-rose-500/10 px-2.5 text-xs font-semibold text-rose-600 hover:bg-rose-500/20 dark:text-rose-400"
            disabled={busy}
            onClick={() => setReportOpen(true)}
          >
            <Flag size={14} /> Report
          </button>
        )}
      </div>

      {allowModeration && post.fromApi && modBase && (
        <div className="mt-2.5 flex flex-wrap items-center gap-1.5 border-t border-border pt-2.5">
          <button
            type="button"
            className={`${modBtnBase} border-green-600/30 bg-green-600/15 text-green-700 hover:bg-green-600/25 dark:text-green-400`}
            disabled={busy}
            onClick={() => handleModQueueAction('approve')}
          >
            {post.isRemoved ? <RotateCcw size={14} /> : <Check size={14} />}
            {post.isRemoved ? 'Approve / Restore' : 'Approve'}
          </button>
          {!post.isRemoved && (
            <button
              type="button"
              className={`${modBtnBase} border-red-600/30 bg-red-600/15 text-red-700 hover:bg-red-600/25 dark:text-red-400`}
              disabled={busy}
              onClick={() => handleModQueueAction('remove')}
            >
              <Trash2 size={14} /> Remove
            </button>
          )}
          {post.status !== 'spam' && (
            <button
              type="button"
              className={`${modBtnBase} border-orange-500/30 bg-orange-500/15 text-orange-700 hover:bg-orange-500/25 dark:text-orange-400`}
              disabled={busy}
              onClick={() => handleModQueueAction('spam')}
            >
              <Ban size={14} /> Mark as Spam
            </button>
          )}
          <button
            type="button"
            className={`${modBtnBase} border-amber-500/30 bg-amber-500/15 text-amber-700 hover:bg-amber-500/25 dark:text-amber-400`}
            disabled={busy}
            onClick={() => handleModQueueAction(post.isLocked ? 'unlock' : 'lock')}
          >
            {post.isLocked ? <Unlock size={14} /> : <Lock size={14} />}
            {post.isLocked ? 'Unlock Comments' : 'Lock Comments'}
          </button>
          <button
            type="button"
            className={`${modBtnBase} border-blue-600/30 bg-blue-600/15 text-blue-700 hover:bg-blue-600/25 dark:text-blue-400`}
            disabled={busy}
            onClick={() =>
              handlePostControl(
                { isPinned: !post.isPinned },
                !post.isPinned ? 'Post pinned to the top of the community!' : 'Post unpinned.'
              )
            }
          >
            <Pin size={14} /> {post.isPinned ? 'Unpin Post' : 'Pin Post'}
          </button>
          {ownPost && (
            <button
              type="button"
              className={`${modBtnBase} border-green-600/30 bg-green-600/15 text-green-700 hover:bg-green-600/25 dark:text-green-400`}
              disabled={busy}
              onClick={() =>
                handlePostControl(
                  { isDistinguished: !post.isDistinguished },
                  !post.isDistinguished ? 'Post distinguished as MOD.' : 'MOD badge removed from post.'
                )
              }
            >
              <Shield size={14} /> {post.isDistinguished ? 'Undistinguish' : 'Distinguish'}
            </button>
          )}
          <select
            aria-label="Edit post flair"
            disabled={busy}
            value={post.flair || ''}
            onChange={(e) =>
              handlePostControl(
                { flair: e.target.value },
                e.target.value ? `Post flair set to "${e.target.value}".` : 'Post flair cleared.'
              )
            }
            className="min-h-8 rounded-lg border border-purple-500/30 bg-purple-500/10 px-2.5 text-xs font-semibold text-purple-700 dark:text-purple-300"
          >
            <option value="">Flair: None</option>
            {postFlairs.map((f) => (
              <option key={f.id || f.text} value={f.text}>{f.text}</option>
            ))}
            {post.flair && !postFlairs.some((f) => f.text === post.flair) && (
              <option value={post.flair}>{post.flair}</option>
            )}
          </select>
        </div>
      )}

      {allowModeration && !post.fromApi && (
        <div className="mt-2 flex flex-wrap items-center gap-1">
          {removeAsModerator && (
            <button type="button" className={actionClass} disabled={busy} onClick={handleDelete}>
              <Trash2 size={16} /> Remove post
            </button>
          )}
          {restoreAsModerator && (
            <button type="button" className={actionClass} disabled={busy} onClick={handleRestore}>
              <RotateCcw size={16} /> Restore post
            </button>
          )}
        </div>
      )}

      {feedback && (
        <div
          role="status"
          className="mt-2.5 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-green-500/40 bg-green-500/10 px-3 py-2 text-xs font-medium text-green-700 dark:text-green-400"
        >
          <span className="inline-flex items-center gap-1.5">
            <CheckCircle2 size={14} />
            {feedback.message}
          </span>
          <div className="flex items-center gap-2">
            {feedback.modTab && modDashboardUrl && (
              <Link
                to={`${modDashboardUrl}?tab=${feedback.modTab}`}
                className="font-bold underline"
              >
                View in Mod Dashboard
              </Link>
            )}
            <button type="button" aria-label="Dismiss notification" onClick={() => setFeedback(null)}>
              <X size={14} />
            </button>
          </div>
        </div>
      )}

      {error && <p role="alert" className="mt-2 text-xs font-medium text-red-500">{error}</p>}

      {reportOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" role="dialog" aria-modal="true" aria-label="Report post">
          <form onSubmit={submitReport} className="w-full max-w-md space-y-3 rounded-xl border border-border bg-surface p-5 shadow-xl">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold">Report Post</h3>
              <button type="button" onClick={() => setReportOpen(false)} aria-label="Close report modal">
                <X size={18} />
              </button>
            </div>
            <p className="text-xs text-muted">Choose a reason for reporting "{post.title}":</p>
            <div className="flex flex-wrap gap-1.5">
              {REPORT_REASONS.map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setReportReason(r)}
                  className={`rounded-full border px-3 py-1 text-xs font-semibold transition-colors ${
                    reportReason === r
                      ? 'border-rose-500 bg-rose-500 text-white'
                      : 'border-border bg-page hover:bg-surface-hover'
                  }`}
                >
                  {r}
                </button>
              ))}
            </div>
            <textarea
              rows={2}
              placeholder="Optional details for moderators..."
              value={reportDetails}
              onChange={(e) => setReportDetails(e.target.value)}
              className="w-full rounded-lg border border-border bg-page px-3 py-2 text-sm outline-none focus:border-primary"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setReportOpen(false)}
                className="rounded-lg border border-border px-3 py-1.5 text-xs font-semibold hover:bg-surface-hover"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={busy}
                className="rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-700 disabled:opacity-50"
              >
                {busy ? 'Submitting...' : 'Submit Report'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  )
}
