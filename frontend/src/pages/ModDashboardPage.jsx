import { useCallback, useEffect, useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import {
  AlertTriangle,
  Ban,
  BarChart3,
  Check,
  EyeOff,
  FileText,
  Filter,
  Flag,
  Lock,
  Pin,
  Shield,
  Tag,
  Trash2,
  Unlock,
  Users,
  VolumeX,
} from 'lucide-react'
import api from '../shared/api'
import ModAnalyticsTab from '../components/ModAnalyticsTab'

const cardClass = 'rounded-xl border border-border bg-surface p-4'
const btnClass =
  'inline-flex min-h-8 items-center gap-1.5 rounded-lg border border-border px-2.5 py-1 text-xs font-semibold hover:bg-surface-hover disabled:opacity-50'
const primaryBtnClass =
  'inline-flex min-h-8 items-center gap-1.5 rounded-lg bg-primary px-3 py-1 text-xs font-semibold text-white hover:bg-primary-hover disabled:opacity-50'
const inputClass =
  'w-full rounded-lg border border-border bg-page px-3 py-1.5 text-sm outline-none focus:border-primary'

const QUEUE_TABS = [
  { id: 'reported', label: 'Reported' },
  { id: 'removed', label: 'Removed / Spam' },
  { id: 'edited', label: 'Edited' },
  { id: 'unmoderated', label: 'Unmoderated / Pending' },
]

const SECTIONS = [
  { id: 'queue', label: 'Mod Queue', icon: Shield },
  { id: 'analytics', label: 'Analytics & Health', icon: BarChart3 },
  { id: 'users', label: 'User Management', icon: Users },
  { id: 'rules', label: 'Rules & Removal Reasons', icon: FileText },
  { id: 'flairs', label: 'Post & User Flairs', icon: Tag },
  { id: 'filters', label: 'Safety Filters', icon: Filter },
  { id: 'logs', label: 'Mod Log', icon: AlertTriangle },
]

function itemKey(item) {
  return `${item.targetType}:${item.targetId}`
}

export default function ModDashboardPage() {
  const params = useParams()
  const [searchParams] = useSearchParams()
  const name = params.communityName || params.name
  const modBase = `/communities/${encodeURIComponent(name)}/mod`

  const initialTab = QUEUE_TABS.some((t) => t.id === searchParams.get('tab'))
    ? searchParams.get('tab')
    : 'reported'

  const [section, setSection] = useState('queue')
  const [queueTab, setQueueTab] = useState(initialTab)
  const [queueItems, setQueueItems] = useState([])
  const [queueCounts, setQueueCounts] = useState({ reported: 0, pending: 0 })
  const [selectedKeys, setSelectedKeys] = useState([])
  const [removalReasonId, setRemovalReasonId] = useState('')
  const [customReason, setCustomReason] = useState('')

  const [settings, setSettings] = useState({
    rules: [],
    removalReasons: [],
    postFlairs: [],
    userFlairs: [],
    safetyFilters: { bannedWords: [], minAccountAgeDays: 0, minKarma: 0, action: 'flag' },
  })
  const [usersData, setUsersData] = useState({ members: [], searchResults: [] })
  const [userSearch, setUserSearch] = useState('')
  const [userFilter, setUserFilter] = useState('all')
  const [logs, setLogs] = useState([])
  const [logActionFilter, setLogActionFilter] = useState('')

  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  // Form states
  const [newRule, setNewRule] = useState({ title: '', description: '', removalReasonId: '' })
  const [newReason, setNewReason] = useState({ title: '', message: '' })
  const [newPostFlair, setNewPostFlair] = useState({ text: '', color: '#ff4500' })
  const [newUserFlair, setNewUserFlair] = useState({ text: '', color: '#2563eb' })
  const [bannedWordsText, setBannedWordsText] = useState('')

  const loadSettings = useCallback(async () => {
    const { data } = await api.get(`${modBase}/settings`)
    setSettings(data)
    setBannedWordsText((data.safetyFilters?.bannedWords || []).join(', '))
  }, [modBase])

  const loadQueue = useCallback(async () => {
    const { data } = await api.get(`${modBase}/queue?tab=${queueTab}`)
    setQueueItems(data.items || [])
    if (data.counts) setQueueCounts(data.counts)
    setSelectedKeys([])
  }, [modBase, queueTab])

  const loadUsers = useCallback(async (q = '') => {
    const { data } = await api.get(`${modBase}/users?q=${encodeURIComponent(q)}`)
    setUsersData(data)
  }, [modBase])

  const loadLogs = useCallback(async () => {
    const q = logActionFilter ? `?action=${encodeURIComponent(logActionFilter)}` : ''
    const { data } = await api.get(`${modBase}/logs${q}`)
    setLogs(data.logs || [])
  }, [modBase, logActionFilter])

  useEffect(() => {
    let active = true
    setLoading(true)
    setError('')
    Promise.all([loadSettings(), loadQueue()])
      .catch((err) => {
        if (active) setError(err.response?.data?.message || 'Unable to load moderator dashboard.')
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => { active = false }
  }, [loadSettings, loadQueue])

  useEffect(() => {
    if (section === 'users') loadUsers(userSearch).catch((e) => setError(e.response?.data?.message || e.message))
    if (section === 'logs') loadLogs().catch((e) => setError(e.response?.data?.message || e.message))
  }, [section, loadUsers, loadLogs, userSearch])

  async function runTask(fn, msg = '') {
    setBusy(true)
    setError('')
    setNotice('')
    try {
      await fn()
      if (msg) setNotice(msg)
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Action failed.')
    } finally {
      setBusy(false)
    }
  }

  function toggleSelect(item) {
    const key = itemKey(item)
    setSelectedKeys((prev) => (prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]))
  }

  function toggleSelectAll() {
    if (selectedKeys.length === queueItems.length) setSelectedKeys([])
    else setSelectedKeys(queueItems.map(itemKey))
  }

  async function handleQueueAction(items, action) {
    if (!items.length) return
    await runTask(async () => {
      await api.post(`${modBase}/queue/action`, {
        items: items.map(({ targetType, targetId }) => ({ targetType, targetId })),
        action,
        reason: customReason,
        removalReasonId,
      })
      await loadQueue()
      if (action === 'remove' || action === 'spam') {
        setCustomReason('')
        setRemovalReasonId('')
      }
      if (section === 'logs') await loadLogs()
    }, `Action "${action}" applied to ${items.length} item(s).`)
  }

  async function handleBulkAction(action) {
    const chosen = queueItems.filter((item) => selectedKeys.includes(itemKey(item)))
    await handleQueueAction(chosen, action)
  }

  async function handlePostControl(postId, patch) {
    await runTask(async () => {
      await api.patch(`${modBase}/posts/${postId}/controls`, patch)
      await loadQueue()
    }, 'Post controls updated.')
  }

  async function handleUserAction(userId, action, extra = {}) {
    await runTask(async () => {
      await api.post(`${modBase}/users/${userId}/action`, { action, ...extra })
      await loadUsers(userSearch)
    }, `User action "${action}" applied.`)
  }

  async function saveSettingsPatch(patch, msg) {
    await runTask(async () => {
      const { data } = await api.patch(`${modBase}/settings`, patch)
      setSettings(data)
      setBannedWordsText((data.safetyFilters?.bannedWords || []).join(', '))
    }, msg)
  }

  if (loading) return <p role="status" className="p-6">Loading Moderator Dashboard...</p>

  if (error && !queueItems.length && !settings.rules.length && section === 'queue') {
    return (
      <div className="mx-auto max-w-4xl space-y-3 p-6">
        <p role="alert" className="rounded-lg border border-red-500/40 bg-red-500/10 p-3 text-sm">{error}</p>
        <Link className={btnClass} to={`/community/${encodeURIComponent(name)}`}>Back to r/{name}</Link>
      </div>
    )
  }

  const displayedMembers = usersData.members.filter((m) => {
    if (userFilter === 'banned') return m.isBanned
    if (userFilter === 'muted') return m.isMuted
    if (userFilter === 'approved') return m.isApprovedContributor
    return true
  })

  return (
    <section className="mx-auto max-w-6xl space-y-5 p-4 sm:p-6">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-muted">Moderator Dashboard</p>
          <h1 className="text-2xl font-bold">r/{name}</h1>
        </div>
        <Link className={btnClass} to={`/community/${encodeURIComponent(name)}`}>
          Back to r/{name}
        </Link>
      </header>

      {error && <p role="alert" className="rounded-lg border border-red-500/40 bg-red-500/10 p-3 text-sm">{error}</p>}
      {notice && <p role="status" className="rounded-lg border border-green-500/40 bg-green-500/10 p-3 text-sm">{notice}</p>}

      <nav className="flex flex-wrap gap-2" aria-label="Moderation sections">
        {SECTIONS.map(({ id, label, icon: Icon }) => {
          const badgeCount = id === 'queue' ? (queueCounts.reported + queueCounts.pending) : 0
          return (
            <button
              key={id}
              type="button"
              onClick={() => setSection(id)}
              className={section === id ? primaryBtnClass : btnClass}
            >
              <Icon size={14} />
              {label}
              {badgeCount > 0 && (
                <span className="ml-1 rounded-full bg-rose-600 px-1.5 py-0.5 text-[10px] font-bold text-white">
                  {badgeCount}
                </span>
              )}
            </button>
          )
        })}
      </nav>

      {/* 1. MODERATION QUEUE */}
      {section === 'queue' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-2">
              {QUEUE_TABS.map((t) => {
                const count = t.id === 'reported' ? queueCounts.reported : t.id === 'unmoderated' ? queueCounts.pending : 0
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setQueueTab(t.id)}
                    className={queueTab === t.id ? primaryBtnClass : btnClass}
                  >
                    {t.label}
                    {count > 0 && (
                      <span
                        className={`ml-1 rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                          t.id === 'reported'
                            ? 'bg-rose-600 text-white'
                            : 'bg-amber-500 text-white'
                        }`}
                      >
                        {count}
                      </span>
                    )}
                  </button>
                )
              })}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <select
                aria-label="Saved removal reason template"
                className="min-h-8 rounded-lg border border-border bg-surface px-2.5 py-1 text-xs"
                value={removalReasonId}
                onChange={(e) => {
                  const id = e.target.value
                  setRemovalReasonId(id)
                  const tpl = settings.removalReasons.find((r) => r.id === id)
                  setCustomReason(tpl ? `${tpl.title}: ${tpl.message}` : '')
                }}
              >
                <option value="">Optional removal reason template...</option>
                {settings.removalReasons.map((r) => (
                  <option key={r.id} value={r.id}>{r.title}</option>
                ))}
              </select>
              <input
                type="text"
                placeholder="Custom removal note..."
                value={customReason}
                onChange={(e) => setCustomReason(e.target.value)}
                className="min-h-8 min-w-52 rounded-lg border border-border bg-surface px-2.5 py-1 text-xs outline-none focus:border-primary"
              />
              {customReason.trim() && (
                <>
                  <button
                    type="button"
                    disabled={busy}
                    className={primaryBtnClass}
                    onClick={() => {
                      const text = customReason.trim()
                      const newId = crypto.randomUUID()
                      const title = text.length > 32 ? `${text.slice(0, 32)}...` : text
                      const updated = [...settings.removalReasons, { id: newId, title, message: text }]
                      setRemovalReasonId(newId)
                      saveSettingsPatch({ removalReasons: updated }, 'Custom removal reason saved as template.')
                    }}
                  >
                    + Save Template
                  </button>
                  <button
                    type="button"
                    className={btnClass}
                    onClick={() => {
                      setCustomReason('')
                      setRemovalReasonId('')
                    }}
                  >
                    Clear
                  </button>
                </>
              )}
              <span className="text-[11px] text-muted">
                Applies when clicking Remove or Mark as Spam
              </span>
            </div>
          </div>

          {/* Bulk Action Bar */}
          {queueItems.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 rounded-xl border border-border bg-surface p-3">
              <label className="flex items-center gap-2 text-xs font-semibold">
                <input
                  type="checkbox"
                  checked={selectedKeys.length === queueItems.length && queueItems.length > 0}
                  onChange={toggleSelectAll}
                />
                Select all ({selectedKeys.length}/{queueItems.length})
              </label>
              {selectedKeys.length > 0 && (
                <div className="ml-auto flex flex-wrap gap-2">
                  <button type="button" disabled={busy} className={btnClass} onClick={() => handleBulkAction('approve')}>
                    <Check size={14} /> Approve Selected
                  </button>
                  <button type="button" disabled={busy} className={btnClass} onClick={() => handleBulkAction('remove')}>
                    <Trash2 size={14} /> Remove Selected
                  </button>
                  <button type="button" disabled={busy} className={btnClass} onClick={() => handleBulkAction('spam')}>
                    <Ban size={14} /> Mark Spam
                  </button>
                  <button type="button" disabled={busy} className={btnClass} onClick={() => handleBulkAction('ignore_reports')}>
                    <EyeOff size={14} /> Ignore Reports
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Queue Cards */}
          <div className="space-y-3">
            {queueItems.map((item) => {
              const key = itemKey(item)
              const checked = selectedKeys.includes(key)
              return (
                <article key={key} className={`${cardClass} space-y-3`}>
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="flex items-start gap-2.5">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleSelect(item)}
                        aria-label={`Select ${item.targetType}`}
                        className="mt-1"
                      />
                      <div>
                        <div className="flex flex-wrap items-center gap-2 text-xs">
                          <span className="rounded bg-surface-hover px-2 py-0.5 font-semibold uppercase">
                            {item.targetType}
                          </span>
                          <span className="rounded bg-surface-hover px-2 py-0.5 font-semibold">
                            Status: {item.status}
                          </span>
                          {item.reportCount > 0 && (
                            <span className="rounded bg-red-500/15 px-2 py-0.5 font-semibold text-red-500">
                              <Flag size={11} className="mr-1 inline" />
                              {item.reportCount} report(s)
                            </span>
                          )}
                          {item.autoFlagged && (
                            <span className="rounded bg-amber-500/15 px-2 py-0.5 font-semibold text-amber-600">
                              AutoMod: {item.autoFlagReason}
                            </span>
                          )}
                          {item.isPinned && <span className="rounded bg-green-500/15 px-2 py-0.5 font-semibold text-green-600">Pinned</span>}
                          {item.isLocked && <span className="rounded bg-amber-500/15 px-2 py-0.5 font-semibold text-amber-600">Locked</span>}
                          {item.isNsfw && <span className="rounded bg-red-500/15 px-2 py-0.5 font-semibold text-red-500">NSFW</span>}
                          {item.isSpoiler && <span className="rounded bg-surface-hover px-2 py-0.5 font-semibold">Spoiler</span>}
                          {item.flair && <span className="rounded bg-primary/15 px-2 py-0.5 font-semibold text-primary">{item.flair}</span>}
                        </div>

                        {item.targetType === 'comment' && item.parentPost && (
                          <p className="mt-1 text-xs text-muted">
                            In thread: <Link className="underline" to={`/post/${item.parentPost.id}`}>{item.parentPost.title}</Link>
                          </p>
                        )}
                        {item.title && (
                          <h3 className="mt-1 text-base font-bold">
                            <Link className="hover:underline" to={`/post/${item.targetId}`}>{item.title}</Link>
                          </h3>
                        )}
                        <p className="mt-1 text-sm whitespace-pre-wrap text-muted">{item.content}</p>
                      </div>
                    </div>

                    {/* Author Metadata */}
                    <div className="rounded-lg border border-border bg-page px-3 py-2 text-xs text-muted">
                      <p className="font-semibold text-text">u/{item.author?.username || '[deleted]'}</p>
                      <p>Age: {item.author?.accountAgeDays ?? 0}d · Karma: {item.author?.karma ?? 0}</p>
                      <p>Prior warnings: {item.author?.warningsCount ?? 0}</p>
                    </div>
                  </div>

                  {/* Report Reasons */}
                  {item.reports?.length > 0 && (
                    <div className="rounded-lg bg-surface-hover p-2.5 text-xs">
                      <p className="font-semibold">Reports:</p>
                      <ul className="mt-1 list-disc pl-4 text-muted">
                        {item.reports.map((r) => (
                          <li key={r.id}>
                            <strong>{r.reason}</strong> {r.details ? `— ${r.details}` : ''} (by u/{r.reporter})
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {item.removalReason && (
                    <p className="text-xs text-red-500">Removal reason: {item.removalReason}</p>
                  )}

                  {/* Inline One-Click Triage & Post Controls */}
                  <div className="flex flex-wrap items-center gap-2 border-t border-border pt-2.5">
                    <button type="button" disabled={busy} className="inline-flex min-h-8 items-center gap-1.5 rounded-lg border border-green-600/30 bg-green-600/15 px-2.5 py-1 text-xs font-semibold text-green-700 hover:bg-green-600/25 disabled:opacity-50 dark:text-green-400" onClick={() => handleQueueAction([item], 'approve')}>
                      <Check size={13} /> Approve
                    </button>
                    <button type="button" disabled={busy} className="inline-flex min-h-8 items-center gap-1.5 rounded-lg border border-red-600/30 bg-red-600/15 px-2.5 py-1 text-xs font-semibold text-red-700 hover:bg-red-600/25 disabled:opacity-50 dark:text-red-400" onClick={() => handleQueueAction([item], 'remove')}>
                      <Trash2 size={13} /> Remove
                    </button>
                    <button type="button" disabled={busy} className="inline-flex min-h-8 items-center gap-1.5 rounded-lg border border-orange-500/30 bg-orange-500/15 px-2.5 py-1 text-xs font-semibold text-orange-700 hover:bg-orange-500/25 disabled:opacity-50 dark:text-orange-400" onClick={() => handleQueueAction([item], 'spam')}>
                      <Ban size={13} /> Mark as Spam
                    </button>
                    {item.targetType === 'post' && (
                      <button
                        type="button"
                        disabled={busy}
                        className="inline-flex min-h-8 items-center gap-1.5 rounded-lg border border-amber-500/30 bg-amber-500/15 px-2.5 py-1 text-xs font-semibold text-amber-700 hover:bg-amber-500/25 disabled:opacity-50 dark:text-amber-400"
                        onClick={() => handleQueueAction([item], item.isLocked ? 'unlock' : 'lock')}
                      >
                        {item.isLocked ? <Unlock size={13} /> : <Lock size={13} />}
                        {item.isLocked ? 'Unlock Comments' : 'Lock Comments'}
                      </button>
                    )}
                    {item.reportCount > 0 && (
                      <button type="button" disabled={busy} className={btnClass} onClick={() => handleQueueAction([item], 'ignore_reports')}>
                        <EyeOff size={13} /> Ignore Reports
                      </button>
                    )}

                    {item.targetType === 'post' && (
                      <>
                        <button
                          type="button"
                          disabled={busy}
                          className="inline-flex min-h-8 items-center gap-1.5 rounded-lg border border-blue-600/30 bg-blue-600/15 px-2.5 py-1 text-xs font-semibold text-blue-700 hover:bg-blue-600/25 disabled:opacity-50 dark:text-blue-400"
                          onClick={() => handlePostControl(item.targetId, { isPinned: !item.isPinned })}
                        >
                          <Pin size={13} /> {item.isPinned ? 'Unpin' : 'Pin'}
                        </button>
                        <button
                          type="button"
                          disabled={busy}
                          className={btnClass}
                          onClick={() => handlePostControl(item.targetId, { isNsfw: !item.isNsfw })}
                        >
                          {item.isNsfw ? 'Unmark NSFW' : 'NSFW'}
                        </button>
                        <button
                          type="button"
                          disabled={busy}
                          className={btnClass}
                          onClick={() => handlePostControl(item.targetId, { isSpoiler: !item.isSpoiler })}
                        >
                          {item.isSpoiler ? 'Unmark Spoiler' : 'Spoiler'}
                        </button>
                        <select
                          aria-label="Post flair"
                          className="rounded-lg border border-border bg-page px-2 py-1 text-xs"
                          value={item.flair || ''}
                          onChange={(e) => handlePostControl(item.targetId, { flair: e.target.value })}
                        >
                          <option value="">No flair</option>
                          {settings.postFlairs.map((f) => (
                            <option key={f.id} value={f.text}>{f.text}</option>
                          ))}
                        </select>
                      </>
                    )}
                  </div>
                </article>
              )
            })}
            {!queueItems.length && (
              <p className={cardClass}>No items in the "{queueTab}" queue.</p>
            )}
          </div>
        </div>
      )}

      {/* 1.5 ANALYTICS & COMMUNITY HEALTH */}
      {section === 'analytics' && <ModAnalyticsTab communityName={name} />}

      {/* 2. USER MANAGEMENT */}
      {section === 'users' && (
        <div className="space-y-4">
          <div className={`${cardClass} space-y-3`}>
            <h2 className="text-base font-bold">Find User to Moderate</h2>
            <input
              type="search"
              placeholder="Search any user by username..."
              value={userSearch}
              onChange={(e) => setUserSearch(e.target.value)}
              className={inputClass}
            />
            {usersData.searchResults.length > 0 && (
              <div className="space-y-2">
                {usersData.searchResults.map((u) => (
                  <div key={u.userId} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border p-2.5 text-sm">
                    <span>u/{u.username} · {u.karma} karma · {u.accountAgeDays}d old</span>
                    <div className="flex flex-wrap gap-1.5">
                      <button type="button" className={btnClass} onClick={() => handleUserAction(u.userId, 'ban_temp', { days: 7, reason: 'Temporary 7-day ban' })}>Temp Ban (7d)</button>
                      <button type="button" className={btnClass} onClick={() => handleUserAction(u.userId, 'ban_perm', { reason: 'Permanent ban' })}>Perm Ban</button>
                      <button type="button" className={btnClass} onClick={() => handleUserAction(u.userId, 'mute', { days: 3, reason: 'Muted 3 days' })}>Mute (3d)</button>
                      <button type="button" className={btnClass} onClick={() => handleUserAction(u.userId, 'approve_contributor')}>Approve Contributor</button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="flex flex-wrap gap-2">
            {[
              { id: 'all', label: 'All Members' },
              { id: 'banned', label: 'Banned' },
              { id: 'muted', label: 'Muted' },
              { id: 'approved', label: 'Approved Contributors' },
            ].map((t) => (
              <button key={t.id} type="button" onClick={() => setUserFilter(t.id)} className={userFilter === t.id ? primaryBtnClass : btnClass}>
                {t.label}
              </button>
            ))}
          </div>

          <div className="space-y-2">
            {displayedMembers.map((m) => (
              <div key={m.userId} className={`${cardClass} flex flex-wrap items-center justify-between gap-3`}>
                <div className="text-sm">
                  <p className="font-bold">
                    u/{m.username}
                    {m.userFlair && <span className="ml-2 rounded bg-primary/15 px-2 py-0.5 text-xs text-primary">{m.userFlair}</span>}
                    {m.isApprovedContributor && <span className="ml-2 rounded bg-green-500/15 px-2 py-0.5 text-xs text-green-600">Approved</span>}
                    {m.isBanned && <span className="ml-2 rounded bg-red-500/15 px-2 py-0.5 text-xs text-red-500">Banned ({m.banType})</span>}
                    {m.isMuted && <span className="ml-2 rounded bg-amber-500/15 px-2 py-0.5 text-xs text-amber-600">Muted</span>}
                  </p>
                  <p className="text-xs text-muted">Role: {m.role} · Karma: {m.karma} · Warnings: {m.warningsCount}</p>
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  {m.isBanned ? (
                    <button type="button" disabled={busy} className={btnClass} onClick={() => handleUserAction(m.userId, 'unban')}>Unban</button>
                  ) : (
                    <>
                      <button type="button" disabled={busy} className={btnClass} onClick={() => handleUserAction(m.userId, 'ban_temp', { days: 7, reason: 'Temporary 7-day ban' })}>
                        <Ban size={12} /> Temp Ban
                      </button>
                      <button type="button" disabled={busy} className={btnClass} onClick={() => handleUserAction(m.userId, 'ban_perm', { reason: 'Permanent ban' })}>
                        Perm Ban
                      </button>
                    </>
                  )}
                  {m.isMuted ? (
                    <button type="button" disabled={busy} className={btnClass} onClick={() => handleUserAction(m.userId, 'unmute')}>Unmute</button>
                  ) : (
                    <button type="button" disabled={busy} className={btnClass} onClick={() => handleUserAction(m.userId, 'mute', { days: 3, reason: 'Muted 3 days' })}>
                      <VolumeX size={12} /> Mute
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={busy}
                    className={btnClass}
                    onClick={() => handleUserAction(m.userId, m.isApprovedContributor ? 'remove_contributor' : 'approve_contributor')}
                  >
                    {m.isApprovedContributor ? 'Unapprove' : 'Approve'}
                  </button>
                  <select
                    aria-label={`User flair for ${m.username}`}
                    className="rounded-lg border border-border bg-page px-2 py-1 text-xs"
                    value={m.userFlair || ''}
                    onChange={(e) => handleUserAction(m.userId, 'set_flair', { flair: e.target.value })}
                  >
                    <option value="">No user flair</option>
                    {settings.userFlairs.map((f) => (
                      <option key={f.id} value={f.text}>{f.text}</option>
                    ))}
                  </select>
                </div>
              </div>
            ))}
            {!displayedMembers.length && <p className={cardClass}>No matching users found.</p>}
          </div>
        </div>
      )}

      {/* 3. RULES & REMOVAL REASONS */}
      {section === 'rules' && (
        <div className="grid gap-5 md:grid-cols-2">
          <div className={`${cardClass} space-y-3`}>
            <h2 className="text-base font-bold">Community Rules</h2>
            <input
              type="text"
              placeholder="Rule title"
              value={newRule.title}
              onChange={(e) => setNewRule({ ...newRule, title: e.target.value })}
              className={inputClass}
            />
            <textarea
              placeholder="Rule description"
              value={newRule.description}
              onChange={(e) => setNewRule({ ...newRule, description: e.target.value })}
              className={inputClass}
              rows={2}
            />
            <select
              className={inputClass}
              value={newRule.removalReasonId}
              onChange={(e) => setNewRule({ ...newRule, removalReasonId: e.target.value })}
            >
              <option value="">Link to saved removal reason (optional)</option>
              {settings.removalReasons.map((r) => (
                <option key={r.id} value={r.id}>{r.title}</option>
              ))}
            </select>
            <button
              type="button"
              disabled={busy || !newRule.title.trim()}
              className={primaryBtnClass}
              onClick={() => {
                const updated = [...settings.rules, { ...newRule, title: newRule.title.trim() }]
                setNewRule({ title: '', description: '', removalReasonId: '' })
                saveSettingsPatch({ rules: updated }, 'Rule added.')
              }}
            >
              Add Rule
            </button>
            <ul className="space-y-2 pt-2">
              {settings.rules.map((r, idx) => (
                <li key={idx} className="flex items-start justify-between gap-2 rounded-lg border border-border p-2.5 text-sm">
                  <div>
                    <p className="font-semibold">{idx + 1}. {r.title}</p>
                    {r.description && <p className="text-xs text-muted">{r.description}</p>}
                  </div>
                  <button
                    type="button"
                    className={btnClass}
                    onClick={() => saveSettingsPatch({ rules: settings.rules.filter((_, i) => i !== idx) }, 'Rule removed.')}
                  >
                    Delete
                  </button>
                </li>
              ))}
            </ul>
          </div>

          <div className={`${cardClass} space-y-3`}>
            <h2 className="text-base font-bold">Saved Removal Reasons</h2>
            <input
              type="text"
              placeholder="Template title (e.g. No Self-Promotion)"
              value={newReason.title}
              onChange={(e) => setNewReason({ ...newReason, title: e.target.value })}
              className={inputClass}
            />
            <textarea
              placeholder="Removal comment message sent to the author..."
              value={newReason.message}
              onChange={(e) => setNewReason({ ...newReason, message: e.target.value })}
              className={inputClass}
              rows={2}
            />
            <button
              type="button"
              disabled={busy || !newReason.title.trim() || !newReason.message.trim()}
              className={primaryBtnClass}
              onClick={() => {
                const updated = [...settings.removalReasons, { id: crypto.randomUUID(), ...newReason }]
                setNewReason({ title: '', message: '' })
                saveSettingsPatch({ removalReasons: updated }, 'Removal reason saved.')
              }}
            >
              Save Removal Reason
            </button>
            <ul className="space-y-2 pt-2">
              {settings.removalReasons.map((r) => (
                <li key={r.id} className="flex items-start justify-between gap-2 rounded-lg border border-border p-2.5 text-sm">
                  <div>
                    <p className="font-semibold">{r.title}</p>
                    <p className="text-xs text-muted">{r.message}</p>
                  </div>
                  <button
                    type="button"
                    className={btnClass}
                    onClick={() => saveSettingsPatch({ removalReasons: settings.removalReasons.filter((x) => x.id !== r.id) }, 'Removal reason deleted.')}
                  >
                    Delete
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}

      {/* 4. FLAIRS */}
      {section === 'flairs' && (
        <div className="grid gap-5 md:grid-cols-2">
          <div className={`${cardClass} space-y-3`}>
            <h2 className="text-base font-bold">Post Flairs</h2>
            <div className="flex gap-2">
              <input
                type="text"
                placeholder="Flair text (e.g. Discussion)"
                value={newPostFlair.text}
                onChange={(e) => setNewPostFlair({ ...newPostFlair, text: e.target.value })}
                className={inputClass}
              />
              <input
                type="color"
                value={newPostFlair.color}
                onChange={(e) => setNewPostFlair({ ...newPostFlair, color: e.target.value })}
                className="h-9 w-12 rounded border border-border"
              />
            </div>
            <button
              type="button"
              disabled={busy || !newPostFlair.text.trim()}
              className={primaryBtnClass}
              onClick={() => {
                const updated = [...settings.postFlairs, { id: crypto.randomUUID(), ...newPostFlair }]
                setNewPostFlair({ text: '', color: '#ff4500' })
                saveSettingsPatch({ postFlairs: updated }, 'Post flair added.')
              }}
            >
              Add Post Flair
            </button>
            <div className="flex flex-wrap gap-2 pt-2">
              {settings.postFlairs.map((f) => (
                <span key={f.id} className="inline-flex items-center gap-2 rounded-full border border-border px-3 py-1 text-xs font-semibold">
                  <span className="size-2.5 rounded-full" style={{ backgroundColor: f.color }} />
                  {f.text}
                  <button type="button" onClick={() => saveSettingsPatch({ postFlairs: settings.postFlairs.filter((x) => x.id !== f.id) }, 'Flair removed.')}>×</button>
                </span>
              ))}
            </div>
          </div>

          <div className={`${cardClass} space-y-3`}>
            <h2 className="text-base font-bold">User Flairs</h2>
            <div className="flex gap-2">
              <input
                type="text"
                placeholder="User flair (e.g. Verified Dev)"
                value={newUserFlair.text}
                onChange={(e) => setNewUserFlair({ ...newUserFlair, text: e.target.value })}
                className={inputClass}
              />
              <input
                type="color"
                value={newUserFlair.color}
                onChange={(e) => setNewUserFlair({ ...newUserFlair, color: e.target.value })}
                className="h-9 w-12 rounded border border-border"
              />
            </div>
            <button
              type="button"
              disabled={busy || !newUserFlair.text.trim()}
              className={primaryBtnClass}
              onClick={() => {
                const updated = [...settings.userFlairs, { id: crypto.randomUUID(), ...newUserFlair }]
                setNewUserFlair({ text: '', color: '#2563eb' })
                saveSettingsPatch({ userFlairs: updated }, 'User flair added.')
              }}
            >
              Add User Flair
            </button>
            <div className="flex flex-wrap gap-2 pt-2">
              {settings.userFlairs.map((f) => (
                <span key={f.id} className="inline-flex items-center gap-2 rounded-full border border-border px-3 py-1 text-xs font-semibold">
                  <span className="size-2.5 rounded-full" style={{ backgroundColor: f.color }} />
                  {f.text}
                  <button type="button" onClick={() => saveSettingsPatch({ userFlairs: settings.userFlairs.filter((x) => x.id !== f.id) }, 'User flair removed.')}>×</button>
                </span>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* 5. SAFETY & AUTO-FILTERS */}
      {section === 'filters' && (
        <div className={`${cardClass} max-w-2xl space-y-4`}>
          <h2 className="text-base font-bold">Automated Keyword & Safety Filters</h2>
          <label className="flex items-center gap-2 rounded-lg border border-border bg-page p-3 text-sm font-medium">
            <input
              type="checkbox"
              checked={settings.requirePostApproval !== false}
              onChange={(e) => setSettings({ ...settings, requirePostApproval: e.target.checked })}
            />
            Require moderator approval before non-moderator posts appear in the public feed
          </label>
          <div>
            <label className="mb-1 block text-xs font-semibold">Banned Words (comma-separated)</label>
            <textarea
              rows={3}
              value={bannedWordsText}
              onChange={(e) => setBannedWordsText(e.target.value)}
              placeholder="spamlink, scam, giveaway..."
              className={inputClass}
            />
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-semibold">Min Account Age (days)</label>
              <input
                type="number"
                min={0}
                value={settings.safetyFilters.minAccountAgeDays ?? 0}
                onChange={(e) => setSettings({
                  ...settings,
                  safetyFilters: { ...settings.safetyFilters, minAccountAgeDays: Number(e.target.value) || 0 },
                })}
                className={inputClass}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">Min Karma</label>
              <input
                type="number"
                min={0}
                value={settings.safetyFilters.minKarma ?? 0}
                onChange={(e) => setSettings({
                  ...settings,
                  safetyFilters: { ...settings.safetyFilters, minKarma: Number(e.target.value) || 0 },
                })}
                className={inputClass}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">Auto Action</label>
              <select
                value={settings.safetyFilters.action || 'flag'}
                onChange={(e) => setSettings({
                  ...settings,
                  safetyFilters: { ...settings.safetyFilters, action: e.target.value },
                })}
                className={inputClass}
              >
                <option value="flag">Auto-Flag (send to Reported queue)</option>
                <option value="remove">Auto-Remove</option>
              </select>
            </div>
          </div>
          <button
            type="button"
            disabled={busy}
            className={primaryBtnClass}
            onClick={() => {
              const bannedWords = bannedWordsText.split(',').map((w) => w.trim()).filter(Boolean)
              saveSettingsPatch({
                requirePostApproval: settings.requirePostApproval !== false,
                safetyFilters: { ...settings.safetyFilters, bannedWords },
              }, 'Safety filters saved.')
            }}
          >
            Save Safety Filters
          </button>
        </div>
      )}

      {/* 6. MOD LOG */}
      {section === 'logs' && (
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-bold">Audit / Mod Log</h2>
            <input
              type="text"
              placeholder="Filter by action (e.g. remove_post)..."
              value={logActionFilter}
              onChange={(e) => setLogActionFilter(e.target.value)}
              className="rounded-lg border border-border bg-surface px-3 py-1 text-xs outline-none"
            />
          </div>
          <div className="space-y-2">
            {logs.map((log) => (
              <div key={log.id} className={`${cardClass} flex flex-wrap items-center justify-between gap-2 text-xs`}>
                <div>
                  <span className="rounded bg-surface-hover px-2 py-0.5 font-semibold">{log.action}</span>
                  <span className="ml-2 font-semibold">u/{log.moderator}</span>
                  <span className="ml-2 text-muted">→ {log.targetLabel || log.targetId}</span>
                  {log.reason && <p className="mt-1 text-muted">Reason: {log.reason}</p>}
                </div>
                <time className="text-muted">{new Date(log.createdAt).toLocaleString()}</time>
              </div>
            ))}
            {!logs.length && <p className={cardClass}>No moderation actions logged yet.</p>}
          </div>
        </div>
      )}
    </section>
  )
}
