import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import {
  AlertTriangle,
  Ban,
  BarChart3,
  Check,
  ChevronDown,
  ChevronUp,
  EyeOff,
  Flag,
  Lock,
  LogOut,
  Pin,
  RefreshCw,
  Settings,
  Shield,
  SlidersHorizontal,
  Trash2,
  Unlock,
  UserPlus,
  Users,
  VolumeX,
  X,
} from 'lucide-react'
import api from '../shared/api'
import { refreshCommunities } from '../features/communities/useCommunities'
import ModAnalyticsTab from '../components/ModAnalyticsTab'

const cardClass = 'rounded-xl border border-border bg-surface p-4'
const btnClass =
  'inline-flex min-h-8 items-center gap-1.5 rounded-lg border border-border bg-surface px-2.5 py-1 text-xs font-semibold hover:bg-surface-hover disabled:opacity-50'
const primaryBtnClass =
  'inline-flex min-h-8 items-center gap-1.5 rounded-lg bg-primary px-3 py-1 text-xs font-semibold text-white hover:bg-primary-hover disabled:opacity-50'
const inputClass =
  'w-full rounded-lg border border-border bg-page px-3 py-1.5 text-sm outline-none focus:border-primary'

const QUEUE_TABS = [
  { id: 'reported', label: 'Reported' },
  { id: 'unmoderated', label: 'Pending / Unmoderated' },
  { id: 'edited', label: 'Edited' },
  { id: 'removed', label: 'Removed / Spam' },
]

const SECTIONS = [
  { id: 'queue', label: 'Queue', icon: Shield },
  { id: 'users', label: 'Users', icon: Users },
  { id: 'settings', label: 'Settings', icon: Settings },
  { id: 'analytics', label: 'Analytics', icon: BarChart3 },
  { id: 'logs', label: 'Mod Log', icon: AlertTriangle },
]

const USERS_TABS = [
  { id: 'list', label: 'Moderation List' },
  { id: 'team', label: 'Mod Team' },
]

const MUTE_DURATIONS = [
  { value: '3', label: '3 days' },
  { value: '7', label: '7 days' },
  { value: '28', label: '28 days' },
  { value: 'permanent', label: 'Permanent' },
]

function itemKey(item) {
  return `${item.targetType}:${item.targetId}`
}

function isCanceled(err) {
  return err?.code === 'ERR_CANCELED' || err?.name === 'CanceledError' || err?.name === 'AbortError'
}

function useDebouncedValue(value, delayMs = 300) {
  const [debounced, setDebounced] = useState(value)
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delayMs)
    return () => clearTimeout(timer)
  }, [value, delayMs])
  return debounced
}

export default function ModDashboardPage() {
  const params = useParams()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const name = params.communityName || params.name
  const modBase = `/communities/${encodeURIComponent(name)}/mod`

  const initialTab = QUEUE_TABS.some((t) => t.id === searchParams.get('tab'))
    ? searchParams.get('tab')
    : 'reported'

  const [section, setSection] = useState('queue')
  const [usersTab, setUsersTab] = useState('list')
  const [showAddRule, setShowAddRule] = useState(false)
  const [showAddReason, setShowAddReason] = useState(false)
  const [showAutoFilters, setShowAutoFilters] = useState(false)
  const [queueTab, setQueueTab] = useState(initialTab)
  const [analyticsRefreshKey, setAnalyticsRefreshKey] = useState(0)

  const [initialLoading, setInitialLoading] = useState(true)
  const [fatalError, setFatalError] = useState('')
  const [settingsReady, setSettingsReady] = useState(false)

  const [queueItems, setQueueItems] = useState([])
  const [queueCounts, setQueueCounts] = useState({ reported: 0, pending: 0 })
  const [queueLoading, setQueueLoading] = useState(false)
  const [selectedKeys, setSelectedKeys] = useState([])
  const [expandedCardKeys, setExpandedCardKeys] = useState([])
  const [showReasonBar, setShowReasonBar] = useState(false)
  const [removalReasonId, setRemovalReasonId] = useState('')
  const [customReason, setCustomReason] = useState('')

  const [settings, setSettings] = useState({
    requirePostApproval: false,
    rules: [],
    removalReasons: [],
    postFlairs: [],
    userFlairs: [],
    safetyFilters: { bannedWords: [], minAccountAgeDays: 0, minKarma: 0, action: 'flag' },
  })
  const [bannedWordsText, setBannedWordsText] = useState('')

  const [usersData, setUsersData] = useState({ members: [], searchResults: [], moderators: [], myRank: -1 })
  const [usersLoading, setUsersLoading] = useState(false)
  const [userSearch, setUserSearch] = useState('')
  const [userFilter, setUserFilter] = useState('all')
  const [muteDuration, setMuteDuration] = useState('3')
  const [newModUsername, setNewModUsername] = useState('')
  const debouncedUserSearch = useDebouncedValue(userSearch, 300)

  const [logs, setLogs] = useState([])
  const [logsLoading, setLogsLoading] = useState(false)
  const [logActionFilter, setLogActionFilter] = useState('')
  const debouncedLogFilter = useDebouncedValue(logActionFilter, 300)

  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  // Form states
  const [newRule, setNewRule] = useState({ title: '', description: '', removalReasonId: '' })
  const [newReason, setNewReason] = useState({ title: '', message: '' })
  const [newPostFlair, setNewPostFlair] = useState({ text: '', color: '#ff4500' })
  const [newUserFlair, setNewUserFlair] = useState({ text: '', color: '#2563eb' })

  const queueAbortRef = useRef(null)
  const usersAbortRef = useRef(null)
  const logsAbortRef = useRef(null)

  const applySettings = useCallback((data) => {
    setSettings({
      requirePostApproval: Boolean(data.requirePostApproval),
      rules: data.rules || [],
      removalReasons: data.removalReasons || [],
      postFlairs: data.postFlairs || [],
      userFlairs: data.userFlairs || [],
      safetyFilters: data.safetyFilters || { bannedWords: [], minAccountAgeDays: 0, minKarma: 0, action: 'flag' },
    })
    setBannedWordsText((data.safetyFilters?.bannedWords || []).join(', '))
  }, [])

  const loadSettings = useCallback(async (signal) => {
    const { data } = await api.get(`${modBase}/settings`, { signal })
    applySettings(data)
    return data
  }, [modBase, applySettings])

  const loadQueue = useCallback(async (signal) => {
    if (!signal) {
      queueAbortRef.current?.abort()
    }
    const controller = signal ? null : new AbortController()
    const activeSignal = signal || controller.signal
    if (controller) queueAbortRef.current = controller

    setQueueLoading(true)
    try {
      const { data } = await api.get(`${modBase}/queue?tab=${queueTab}`, { signal: activeSignal })
      setQueueItems(data.items || [])
      if (data.counts) setQueueCounts(data.counts)
      setSelectedKeys([])
      setError('')
    } catch (err) {
      if (!isCanceled(err)) {
        setError(err.response?.data?.message || 'Failed to load moderation queue.')
      }
    } finally {
      if (!activeSignal.aborted) {
        setQueueLoading(false)
      }
    }
  }, [modBase, queueTab])

  const loadUsers = useCallback(async (q = '', signal) => {
    if (!signal) {
      usersAbortRef.current?.abort()
    }
    const controller = signal ? null : new AbortController()
    const activeSignal = signal || controller.signal
    if (controller) usersAbortRef.current = controller

    setUsersLoading(true)
    try {
      const { data } = await api.get(`${modBase}/users?q=${encodeURIComponent(q)}`, { signal: activeSignal })
      setUsersData({
        members: data.members || [],
        searchResults: data.searchResults || [],
        moderators: data.moderators || [],
        myRank: typeof data.myRank === 'number' ? data.myRank : -1,
      })
      setError('')
    } catch (err) {
      if (!isCanceled(err)) {
        setError(err.response?.data?.message || 'Failed to load community users.')
      }
    } finally {
      if (!activeSignal.aborted) {
        setUsersLoading(false)
      }
    }
  }, [modBase])

  const loadLogs = useCallback(async (actionFilter = '', signal) => {
    if (!signal) {
      logsAbortRef.current?.abort()
    }
    const controller = signal ? null : new AbortController()
    const activeSignal = signal || controller.signal
    if (controller) logsAbortRef.current = controller

    setLogsLoading(true)
    try {
      const q = actionFilter.trim() ? `?action=${encodeURIComponent(actionFilter.trim())}` : ''
      const { data } = await api.get(`${modBase}/logs${q}`, { signal: activeSignal })
      setLogs(data.logs || [])
      setError('')
    } catch (err) {
      if (!isCanceled(err)) {
        setError(err.response?.data?.message || 'Failed to load moderation log.')
      }
    } finally {
      if (!activeSignal.aborted) {
        setLogsLoading(false)
      }
    }
  }, [modBase])

  // Initial settings load (verifies moderator access once per community)
  const initializeDashboard = useCallback(async (signal) => {
    setInitialLoading(true)
    setFatalError('')
    setError('')
    setSettingsReady(false)
    try {
      await loadSettings(signal)
      if (!signal?.aborted) {
        setSettingsReady(true)
      }
    } catch (err) {
      if (!isCanceled(err)) {
        setFatalError(err.response?.data?.message || 'Unable to load moderator dashboard.')
      }
    } finally {
      if (!signal?.aborted) {
        setInitialLoading(false)
      }
    }
  }, [loadSettings])

  useEffect(() => {
    const controller = new AbortController()
    initializeDashboard(controller.signal)
    return () => controller.abort()
  }, [initializeDashboard])

  // Fetch queue independently whenever queue tab changes (or after initial settings load)
  useEffect(() => {
    if (!settingsReady || section !== 'queue') return
    const controller = new AbortController()
    queueAbortRef.current?.abort()
    queueAbortRef.current = controller
    loadQueue(controller.signal)
    return () => {
      controller.abort()
      if (queueAbortRef.current === controller) queueAbortRef.current = null
    }
  }, [settingsReady, section, loadQueue])

  // Fetch users independently with debounced search
  useEffect(() => {
    if (!settingsReady || section !== 'users') return
    const controller = new AbortController()
    usersAbortRef.current?.abort()
    usersAbortRef.current = controller
    loadUsers(debouncedUserSearch, controller.signal)
    return () => {
      controller.abort()
      if (usersAbortRef.current === controller) usersAbortRef.current = null
    }
  }, [settingsReady, section, debouncedUserSearch, loadUsers])

  // Fetch logs independently with debounced action filter
  useEffect(() => {
    if (!settingsReady || section !== 'logs') return
    const controller = new AbortController()
    logsAbortRef.current?.abort()
    logsAbortRef.current = controller
    loadLogs(debouncedLogFilter, controller.signal)
    return () => {
      controller.abort()
      if (logsAbortRef.current === controller) logsAbortRef.current = null
    }
  }, [settingsReady, section, debouncedLogFilter, loadLogs])

  // Abort any in-flight manual requests on unmount
  useEffect(() => {
    return () => {
      queueAbortRef.current?.abort()
      usersAbortRef.current?.abort()
      logsAbortRef.current?.abort()
    }
  }, [])

  function handleSectionChange(nextSection) {
    setSection(nextSection)
    setNotice('')
    setError('')
  }

  async function handleRefreshActive() {
    setError('')
    setNotice('')
    if (section === 'queue') {
      await loadQueue()
    } else if (section === 'users') {
      await loadUsers(debouncedUserSearch)
    } else if (section === 'settings') {
      await runTask(async () => {
        await loadSettings()
      }, 'Settings refreshed.')
    } else if (section === 'analytics') {
      setAnalyticsRefreshKey((k) => k + 1)
    } else if (section === 'logs') {
      await loadLogs(debouncedLogFilter)
    }
  }

  async function runTask(fn, msg = '') {
    setBusy(true)
    setError('')
    setNotice('')
    try {
      await fn()
      if (msg) setNotice(msg)
    } catch (err) {
      if (!isCanceled(err)) {
        setError(err.response?.data?.message || err.message || 'Action failed.')
      }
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

  function toggleCardControls(key) {
    setExpandedCardKeys((prev) => (prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]))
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
      await loadUsers(debouncedUserSearch)
    }, `User action "${action}" applied.`)
  }

  async function handleAddModerator(e) {
    e.preventDefault()
    const username = newModUsername.trim()
    if (!username) return
    await runTask(async () => {
      await api.post(`/communities/${encodeURIComponent(name)}/moderators`, { username })
      setNewModUsername('')
      await loadUsers(debouncedUserSearch)
      refreshCommunities()
    }, `Added u/${username.replace(/^u\//i, '')} as a moderator.`)
  }

  async function handleRemoveModerator(mod) {
    if (!window.confirm(`Remove u/${mod.username} from the moderator team?`)) return
    await runTask(async () => {
      await api.delete(`/communities/${encodeURIComponent(name)}/moderators/${encodeURIComponent(mod.id)}`)
      await loadUsers(debouncedUserSearch)
      refreshCommunities()
    }, `Removed u/${mod.username} from the moderator team.`)
  }

  async function handleLeaveModerator() {
    const isLast = usersData.moderators.length <= 1
    const msg = isLast
      ? `You are the last moderator of r/${name}. Leaving will make the community unmoderated (it will NOT be deleted). Are you sure?`
      : `Leave the moderator team of r/${name}? You will keep your subscription if you joined, but lose moderator access immediately.`
    if (!window.confirm(msg)) return
    await runTask(async () => {
      await api.post(`${modBase}/leave`)
      refreshCommunities()
      navigate(`/community/${encodeURIComponent(name)}`, { replace: true })
    })
  }

  async function saveSettingsPatch(patch, msg) {
    await runTask(async () => {
      const { data } = await api.patch(`${modBase}/settings`, patch)
      applySettings(data)
    }, msg)
  }

  if (initialLoading) {
    return (
      <div className="space-y-3 py-6">
        <p role="status" className="text-sm text-muted">Loading Moderator Dashboard...</p>
      </div>
    )
  }

  if (fatalError) {
    return (
      <div className="space-y-4 py-6">
        <div role="alert" className="rounded-xl border border-red-500/40 bg-red-500/10 p-4 text-sm">
          <p className="font-semibold text-red-600 dark:text-red-400">Could not open Moderator Dashboard</p>
          <p className="mt-1 text-muted">{fatalError}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" className={primaryBtnClass} onClick={() => initializeDashboard()}>
            <RefreshCw size={14} /> Retry
          </button>
          <Link className={btnClass} to={`/community/${encodeURIComponent(name)}`}>
            Back to r/{name}
          </Link>
        </div>
      </div>
    )
  }

  const displayedMembers = usersData.members.filter((m) => {
    if (userFilter === 'banned') return m.isBanned
    if (userFilter === 'muted') return m.isMuted
    if (userFilter === 'approved') return m.isApprovedContributor
    return true
  })

  const totalQueueBadge = (queueCounts.reported || 0) + (queueCounts.pending || 0)
  const isRefreshingActive =
    (section === 'queue' && queueLoading) ||
    (section === 'users' && usersLoading) ||
    (section === 'logs' && logsLoading) ||
    busy

  return (
    <section className="space-y-4 pb-8">
      {/* Header */}
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-3">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-wide text-muted">Moderator Dashboard</p>
          <h1 className="text-xl font-bold">r/{name}</h1>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={isRefreshingActive}
            onClick={handleRefreshActive}
            className={btnClass}
            title="Refresh current section"
          >
            <RefreshCw size={13} className={isRefreshingActive ? 'animate-spin' : ''} />
            Refresh
          </button>
          <Link className={btnClass} to={`/community/${encodeURIComponent(name)}`}>
            Back to r/{name}
          </Link>
        </div>
      </header>

      {/* Dismissible feedback banners */}
      {error && (
        <div role="alert" className="flex items-center justify-between gap-2 rounded-lg border border-red-500/40 bg-red-500/10 px-3 py-2 text-xs font-medium text-red-600 dark:text-red-400">
          <span>{error}</span>
          <button type="button" aria-label="Dismiss error" onClick={() => setError('')}>
            <X size={14} />
          </button>
        </div>
      )}
      {notice && (
        <div role="status" className="flex items-center justify-between gap-2 rounded-lg border border-green-500/40 bg-green-500/10 px-3 py-2 text-xs font-medium text-green-700 dark:text-green-400">
          <span>{notice}</span>
          <button type="button" aria-label="Dismiss notice" onClick={() => setNotice('')}>
            <X size={14} />
          </button>
        </div>
      )}

      {/* Main 5-Tab Navigation */}
      <nav className="flex flex-wrap gap-1.5" aria-label="Moderation sections">
        {SECTIONS.map(({ id, label, icon: Icon }) => {
          const badgeCount = id === 'queue' ? totalQueueBadge : 0
          return (
            <button
              key={id}
              type="button"
              onClick={() => handleSectionChange(id)}
              className={section === id ? primaryBtnClass : btnClass}
            >
              <Icon size={14} />
              {label}
              {badgeCount > 0 && (
                <span className="ml-0.5 rounded-full bg-rose-600 px-1.5 py-0.5 text-[10px] font-bold leading-none text-white">
                  {badgeCount}
                </span>
              )}
            </button>
          )
        })}
      </nav>

      {/* 1. MODERATION QUEUE */}
      {section === 'queue' && (
        <div className="space-y-3">
          {/* Segmented Queue Tabs */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-1 rounded-xl border border-border bg-surface p-1">
              {QUEUE_TABS.map((t) => {
                const count = t.id === 'reported' ? queueCounts.reported : t.id === 'unmoderated' ? queueCounts.pending : 0
                const active = queueTab === t.id
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setQueueTab(t.id)}
                    className={`inline-flex min-h-8 items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors ${
                      active ? 'bg-primary text-white' : 'text-muted hover:bg-surface-hover hover:text-text'
                    }`}
                  >
                    {t.label}
                    {count > 0 && (
                      <span
                        className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold leading-none ${
                          active
                            ? 'bg-white/25 text-white'
                            : t.id === 'reported'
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

            <button
              type="button"
              onClick={() => setShowReasonBar((v) => !v)}
              className={customReason.trim() ? primaryBtnClass : btnClass}
            >
              <SlidersHorizontal size={13} />
              Removal reason{customReason.trim() ? ' (set)' : ''}
              {showReasonBar ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
            </button>
          </div>

          {/* Collapsible Removal Reason Bar */}
          {showReasonBar && (
            <div className={`${cardClass} space-y-2`}>
              <p className="text-xs text-muted">
                Optional: choose a template or write a note applied when you click <strong>Remove</strong> or <strong>Mark Spam</strong>.
              </p>
              <div className="grid gap-2 sm:grid-cols-2">
                <select
                  aria-label="Saved removal reason template"
                  className={inputClass}
                  value={removalReasonId}
                  onChange={(e) => {
                    const id = e.target.value
                    setRemovalReasonId(id)
                    const tpl = settings.removalReasons.find((r) => r.id === id)
                    setCustomReason(tpl ? `${tpl.title}: ${tpl.message}` : '')
                  }}
                >
                  <option value="">Choose saved template...</option>
                  {settings.removalReasons.map((r) => (
                    <option key={r.id} value={r.id}>{r.title}</option>
                  ))}
                </select>
                <input
                  type="text"
                  placeholder="Or type a custom removal note..."
                  value={customReason}
                  onChange={(e) => setCustomReason(e.target.value)}
                  className={inputClass}
                />
              </div>
              {customReason.trim() && (
                <div className="flex flex-wrap gap-2">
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
                    + Save as Template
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
                </div>
              )}
            </div>
          )}

          {/* Bulk Action Bar */}
          {!queueLoading && queueItems.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 rounded-xl border border-border bg-surface px-3 py-2">
              <label className="flex cursor-pointer items-center gap-2 text-xs font-semibold">
                <input
                  type="checkbox"
                  checked={selectedKeys.length === queueItems.length && queueItems.length > 0}
                  onChange={toggleSelectAll}
                />
                Select all ({selectedKeys.length}/{queueItems.length})
              </label>
              {selectedKeys.length > 0 && (
                <div className="ml-auto flex flex-wrap gap-1.5">
                  <button type="button" disabled={busy} className={btnClass} onClick={() => handleBulkAction('approve')}>
                    <Check size={13} /> Approve
                  </button>
                  <button type="button" disabled={busy} className={btnClass} onClick={() => handleBulkAction('remove')}>
                    <Trash2 size={13} /> Remove
                  </button>
                  <button type="button" disabled={busy} className={btnClass} onClick={() => handleBulkAction('spam')}>
                    <Ban size={13} /> Spam
                  </button>
                  <button type="button" disabled={busy} className={btnClass} onClick={() => handleBulkAction('ignore_reports')}>
                    <EyeOff size={13} /> Ignore Reports
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Queue Items List */}
          {queueLoading ? (
            <div role="status" className={`${cardClass} text-sm text-muted`}>
              Loading queue...
            </div>
          ) : (
            <div className="space-y-3">
              {queueItems.map((item) => {
                const key = itemKey(item)
                const checked = selectedKeys.includes(key)
                const controlsOpen = expandedCardKeys.includes(key)
                return (
                  <article key={key} className={`${cardClass} space-y-2.5`}>
                    {/* Card Header */}
                    <div className="flex items-start gap-2.5">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleSelect(item)}
                        aria-label={`Select ${item.targetType}`}
                        className="mt-1 shrink-0"
                      />
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                          <span className="rounded bg-surface-hover px-1.5 py-0.5 font-bold uppercase">
                            {item.targetType}
                          </span>
                          <span className="rounded bg-surface-hover px-1.5 py-0.5 font-semibold capitalize">
                            {item.status}
                          </span>
                          {item.reportCount > 0 && (
                            <span className="rounded bg-red-500/15 px-1.5 py-0.5 font-semibold text-red-500">
                              <Flag size={10} className="mr-0.5 inline" />
                              {item.reportCount} report{item.reportCount > 1 ? 's' : ''}
                            </span>
                          )}
                          {item.autoFlagged && (
                            <span className="rounded bg-amber-500/15 px-1.5 py-0.5 font-semibold text-amber-600">
                              AutoMod: {item.autoFlagReason}
                            </span>
                          )}
                          {item.isPinned && <span className="rounded bg-green-500/15 px-1.5 py-0.5 font-semibold text-green-600">Pinned</span>}
                          {item.isLocked && <span className="rounded bg-amber-500/15 px-1.5 py-0.5 font-semibold text-amber-600">Locked</span>}
                          {item.isNsfw && <span className="rounded bg-red-500/15 px-1.5 py-0.5 font-semibold text-red-500">NSFW</span>}
                          {item.isSpoiler && <span className="rounded bg-surface-hover px-1.5 py-0.5 font-semibold">Spoiler</span>}
                          {item.flair && <span className="rounded bg-primary/15 px-1.5 py-0.5 font-semibold text-primary">{item.flair}</span>}
                        </div>

                        <p className="text-xs text-muted">
                          <span className="font-semibold text-text">u/{item.author?.username || '[deleted]'}</span>
                          {' · '}{item.author?.karma ?? 0} karma
                          {' · '}{item.author?.warningsCount ?? 0} warning{(item.author?.warningsCount ?? 0) === 1 ? '' : 's'}
                        </p>
                      </div>
                    </div>

                    {/* Content Body */}
                    <div className="space-y-1 pl-6">
                      {item.targetType === 'comment' && item.parentPost && (
                        <p className="text-xs text-muted">
                          In thread:{' '}
                          <Link className="font-medium underline" to={`/post/${item.parentPost.id}`}>
                            {item.parentPost.title}
                          </Link>
                        </p>
                      )}
                      {item.title && (
                        <h3 className="text-sm font-bold leading-snug">
                          <Link className="hover:underline" to={`/post/${item.targetId}`}>{item.title}</Link>
                        </h3>
                      )}
                      {item.content && (
                        <p className="line-clamp-4 whitespace-pre-wrap text-sm text-muted">{item.content}</p>
                      )}
                      {item.reports?.length > 0 && (
                        <div className="mt-2 rounded-lg bg-surface-hover p-2.5 text-xs">
                          <p className="font-semibold">Reports:</p>
                          <ul className="mt-1 list-disc pl-4 text-muted">
                            {item.reports.map((r) => (
                              <li key={r.id}>
                                <strong>{r.reason}</strong> {r.details ? `— ${r.details}` : ''}
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                      {item.removalReason && (
                        <p className="pt-1 text-xs font-medium text-red-500">Removal reason: {item.removalReason}</p>
                      )}
                    </div>

                    {/* Primary Action Row */}
                    <div className="flex flex-wrap items-center gap-1.5 border-t border-border pt-2.5">
                      <button
                        type="button"
                        disabled={busy}
                        className="inline-flex min-h-8 items-center gap-1.5 rounded-lg border border-green-600/30 bg-green-600/15 px-2.5 py-1 text-xs font-semibold text-green-700 hover:bg-green-600/25 disabled:opacity-50 dark:text-green-400"
                        onClick={() => handleQueueAction([item], 'approve')}
                      >
                        <Check size={13} /> Approve
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        className="inline-flex min-h-8 items-center gap-1.5 rounded-lg border border-red-600/30 bg-red-600/15 px-2.5 py-1 text-xs font-semibold text-red-700 hover:bg-red-600/25 disabled:opacity-50 dark:text-red-400"
                        onClick={() => handleQueueAction([item], 'remove')}
                      >
                        <Trash2 size={13} /> Remove
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        className="inline-flex min-h-8 items-center gap-1.5 rounded-lg border border-orange-500/30 bg-orange-500/15 px-2.5 py-1 text-xs font-semibold text-orange-700 hover:bg-orange-500/25 disabled:opacity-50 dark:text-orange-400"
                        onClick={() => handleQueueAction([item], 'spam')}
                      >
                        <Ban size={13} /> Mark Spam
                      </button>
                      {item.reportCount > 0 && (
                        <button
                          type="button"
                          disabled={busy}
                          className={btnClass}
                          onClick={() => handleQueueAction([item], 'ignore_reports')}
                        >
                          <EyeOff size={13} /> Ignore Reports
                        </button>
                      )}
                      {item.targetType === 'post' && (
                        <button
                          type="button"
                          onClick={() => toggleCardControls(key)}
                          className={`${btnClass} ml-auto`}
                          aria-expanded={controlsOpen}
                        >
                          Post controls {controlsOpen ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
                        </button>
                      )}
                    </div>

                    {/* Expandable Secondary Post Controls */}
                    {item.targetType === 'post' && controlsOpen && (
                      <div className="flex flex-wrap items-center gap-1.5 rounded-lg bg-page p-2.5">
                        <button
                          type="button"
                          disabled={busy}
                          className={btnClass}
                          onClick={() => handleQueueAction([item], item.isLocked ? 'unlock' : 'lock')}
                        >
                          {item.isLocked ? <Unlock size={13} /> : <Lock size={13} />}
                          {item.isLocked ? 'Unlock' : 'Lock'}
                        </button>
                        <button
                          type="button"
                          disabled={busy}
                          className={btnClass}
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
                          disabled={busy}
                          className="min-h-8 rounded-lg border border-border bg-surface px-2 py-1 text-xs"
                          value={item.flair || ''}
                          onChange={(e) => handlePostControl(item.targetId, { flair: e.target.value })}
                        >
                          <option value="">No flair</option>
                          {settings.postFlairs.map((f) => (
                            <option key={f.id} value={f.text}>{f.text}</option>
                          ))}
                        </select>
                      </div>
                    )}
                  </article>
                )
              })}

              {!queueItems.length && (
                <p className={`${cardClass} text-sm text-muted`}>
                  No items in the "{QUEUE_TABS.find((t) => t.id === queueTab)?.label || queueTab}" queue.
                </p>
              )}
            </div>
          )}
        </div>
      )}

      {/* 2. USER MANAGEMENT & MOD TEAM */}
      {section === 'users' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-1 rounded-xl border border-border bg-surface p-1">
              {USERS_TABS.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setUsersTab(t.id)}
                  className={`min-h-8 rounded-lg px-3 py-1 text-xs font-semibold transition-colors ${
                    usersTab === t.id
                      ? 'bg-primary text-white'
                      : 'text-muted hover:bg-surface-hover hover:text-text'
                  }`}
                >
                  {t.label}
                  {t.id === 'team' && usersData.moderators.length > 0 && (
                    <span className={`ml-1.5 rounded-full px-1.5 py-0.5 text-[10px] font-bold ${usersTab === 'team' ? 'bg-white/25 text-white' : 'bg-surface-hover text-muted'}`}>
                      {usersData.moderators.length}
                    </span>
                  )}
                </button>
              ))}
            </div>
            {usersTab === 'list' && (
              <label className="flex items-center gap-1.5 text-xs text-muted">
                <span>Mute duration:</span>
                <select
                  aria-label="Default mute duration"
                  value={muteDuration}
                  onChange={(e) => setMuteDuration(e.target.value)}
                  className="min-h-8 rounded-lg border border-border bg-surface px-2 py-1 text-xs text-text"
                >
                  {MUTE_DURATIONS.map((d) => (
                    <option key={d.value} value={d.value}>{d.label}</option>
                  ))}
                </select>
              </label>
            )}
          </div>

          {usersTab === 'team' && (
            <div className="space-y-4">
              <form onSubmit={handleAddModerator} className={`${cardClass} space-y-3`}>
                <h2 className="text-sm font-bold">Add Moderator</h2>
                <div className="flex flex-wrap gap-2">
                  <input
                    type="text"
                    placeholder="Enter username (e.g. alice)..."
                    value={newModUsername}
                    onChange={(e) => setNewModUsername(e.target.value)}
                    className={`${inputClass} min-w-48 flex-1`}
                  />
                  <button type="submit" disabled={busy || !newModUsername.trim()} className={primaryBtnClass}>
                    <UserPlus size={13} /> Add Moderator
                  </button>
                </div>
                <p className="text-xs text-muted">
                  Added moderators are placed at the bottom of the seniority hierarchy and keep independent subscription status.
                </p>
              </form>

              <div className="space-y-2">
                {usersData.moderators.map((mod) => {
                  const canRemove = usersData.myRank >= 0 && usersData.myRank < mod.rank
                  const isMe = mod.rank === usersData.myRank && usersData.myRank >= 0
                  return (
                    <div key={mod.id} className={`${cardClass} flex flex-wrap items-center justify-between gap-3`}>
                      <div className="space-y-0.5 text-sm">
                        <p className="flex flex-wrap items-center gap-1.5 font-bold">
                          <span className="rounded bg-surface-hover px-1.5 py-0.5 text-[11px] font-bold text-muted">
                            #{mod.rank + 1}{mod.isTopMod ? ' Top Mod' : ''}
                          </span>
                          <span>u/{mod.username}</span>
                          {mod.isCreator && (
                            <span className="rounded bg-primary/15 px-1.5 py-0.5 text-[11px] text-primary">Creator</span>
                          )}
                          {isMe && (
                            <span className="rounded bg-blue-500/15 px-1.5 py-0.5 text-[11px] text-blue-600 dark:text-blue-400">You</span>
                          )}
                          {!mod.isSubscribed && (
                            <span className="rounded bg-surface-hover px-1.5 py-0.5 text-[11px] text-muted">Not subscribed</span>
                          )}
                        </p>
                        <p className="text-xs text-muted">
                          Active moderators cannot be banned or muted until removed from the team.
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        {canRemove && (
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => handleRemoveModerator(mod)}
                            className="inline-flex min-h-8 items-center gap-1.5 rounded-lg border border-red-600/30 bg-red-600/10 px-2.5 py-1 text-xs font-semibold text-red-700 hover:bg-red-600/20 disabled:opacity-50 dark:text-red-400"
                          >
                            <Trash2 size={12} /> Remove
                          </button>
                        )}
                        {isMe && (
                          <button
                            type="button"
                            disabled={busy}
                            onClick={handleLeaveModerator}
                            className="inline-flex min-h-8 items-center gap-1.5 rounded-lg border border-amber-500/40 bg-amber-500/10 px-2.5 py-1 text-xs font-semibold text-amber-700 hover:bg-amber-500/20 disabled:opacity-50 dark:text-amber-400"
                          >
                            <LogOut size={12} /> Leave as Moderator
                          </button>
                        )}
                      </div>
                    </div>
                  )
                })}
                {!usersData.moderators.length && (
                  <p className={`${cardClass} text-sm text-muted`}>No active moderators.</p>
                )}
              </div>
            </div>
          )}

          {usersTab === 'list' && (
            <>
              <div className={`${cardClass} space-y-3`}>
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-sm font-bold">Find User to Moderate</h2>
                  {usersLoading && <span className="text-xs text-muted">Searching...</span>}
                </div>
                <input
                  type="search"
                  placeholder="Search any user by username..."
                  value={userSearch}
                  onChange={(e) => setUserSearch(e.target.value)}
                  className={inputClass}
                />
                {usersData.searchResults.length > 0 && (
                  <div className="space-y-2">
                    {usersData.searchResults.map((u) => {
                      const protectedUser = u.isSelf || u.isModerator
                      return (
                        <div key={u.userId} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border p-2.5 text-xs">
                          <span className="flex flex-wrap items-center gap-1.5 font-medium">
                            <span>u/{u.username} · {u.karma} karma · {u.accountAgeDays}d old</span>
                            {u.isModerator && <span className="rounded bg-primary/15 px-1.5 py-0.5 text-[10px] font-bold text-primary">Moderator</span>}
                            {u.isSelf && <span className="rounded bg-blue-500/15 px-1.5 py-0.5 text-[10px] font-bold text-blue-600">You</span>}
                          </span>
                          <div className="flex flex-wrap gap-1.5">
                            {!protectedUser && (
                              <>
                                <button type="button" disabled={busy} className={btnClass} onClick={() => handleUserAction(u.userId, 'ban_temp', { days: 7, reason: 'Temporary 7-day ban' })}>
                                  Temp Ban (7d)
                                </button>
                                <button type="button" disabled={busy} className={btnClass} onClick={() => handleUserAction(u.userId, 'ban_perm', { reason: 'Permanent ban' })}>
                                  Perm Ban
                                </button>
                                <button
                                  type="button"
                                  disabled={busy}
                                  className={btnClass}
                                  onClick={() => handleUserAction(u.userId, 'mute', {
                                    days: muteDuration === 'permanent' ? 'permanent' : Number(muteDuration),
                                    reason: muteDuration === 'permanent' ? 'Permanently muted' : `Muted ${muteDuration} days`,
                                  })}
                                >
                                  Mute ({muteDuration === 'permanent' ? 'Perm' : `${muteDuration}d`})
                                </button>
                                <button type="button" disabled={busy} className={btnClass} onClick={() => handleUserAction(u.userId, 'approve_contributor')}>
                                  Approve
                                </button>
                              </>
                            )}
                          </div>
                        </div>
                      )
                    })}
                  </div>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap gap-1.5">
                  {[
                    { id: 'all', label: 'All Users' },
                    { id: 'banned', label: 'Banned' },
                    { id: 'muted', label: 'Muted' },
                    { id: 'approved', label: 'Approved' },
                  ].map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setUserFilter(t.id)}
                      className={userFilter === t.id ? primaryBtnClass : btnClass}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>
              </div>

              {usersLoading && !usersData.members.length ? (
                <p role="status" className={`${cardClass} text-sm text-muted`}>Loading moderation records...</p>
              ) : (
                <div className="space-y-2">
                  {displayedMembers.map((m) => {
                    const protectedUser = m.isSelf || m.isModerator
                    return (
                      <div key={m.userId} className={`${cardClass} space-y-2.5`}>
                        <div className="text-sm">
                          <p className="flex flex-wrap items-center gap-1.5 font-bold">
                            <span>u/{m.username}</span>
                            {m.isModerator && <span className="rounded bg-primary/15 px-1.5 py-0.5 text-[11px] text-primary">Mod #{m.modRank + 1}</span>}
                            {m.isSelf && <span className="rounded bg-blue-500/15 px-1.5 py-0.5 text-[11px] text-blue-600">You</span>}
                            {m.userFlair && <span className="rounded bg-primary/15 px-1.5 py-0.5 text-[11px] text-primary">{m.userFlair}</span>}
                            {m.isApprovedContributor && <span className="rounded bg-green-500/15 px-1.5 py-0.5 text-[11px] text-green-600">Approved</span>}
                            {m.isBanned && <span className="rounded bg-red-500/15 px-1.5 py-0.5 text-[11px] text-red-500">Banned ({m.banType})</span>}
                            {m.isMuted && <span className="rounded bg-amber-500/15 px-1.5 py-0.5 text-[11px] text-amber-600">Muted ({m.muteType || 'temporary'})</span>}
                          </p>
                          <p className="text-xs text-muted">
                            {m.karma} karma · {m.warningsCount} warnings
                            {m.isModerator && ' · Remove from Mod Team before banning or muting'}
                          </p>
                        </div>
                        <div className="flex flex-wrap items-center gap-1.5">
                          {!protectedUser && (
                            <>
                              {m.isBanned ? (
                                <button type="button" disabled={busy} className={btnClass} onClick={() => handleUserAction(m.userId, 'unban')}>
                                  Unban
                                </button>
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
                                <button type="button" disabled={busy} className={btnClass} onClick={() => handleUserAction(m.userId, 'unmute')}>
                                  Unmute
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  disabled={busy}
                                  className={btnClass}
                                  onClick={() => handleUserAction(m.userId, 'mute', {
                                    days: muteDuration === 'permanent' ? 'permanent' : Number(muteDuration),
                                    reason: muteDuration === 'permanent' ? 'Permanently muted' : `Muted ${muteDuration} days`,
                                  })}
                                >
                                  <VolumeX size={12} /> Mute ({muteDuration === 'permanent' ? 'Perm' : `${muteDuration}d`})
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
                            </>
                          )}
                          <select
                            aria-label={`User flair for ${m.username}`}
                            disabled={busy}
                            className="min-h-8 rounded-lg border border-border bg-page px-2 py-1 text-xs"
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
                    )
                  })}
                  {!displayedMembers.length && (
                    <p className={`${cardClass} text-sm text-muted`}>
                      No community users found yet. Use the search box above to find any user.
                    </p>
                  )}
                </div>
              )}
            </>
          )}
        </div>
      )}

      {/* 3. SETTINGS (Simplified single-column cards) */}
      {section === 'settings' && (
        <div className="space-y-4">
          {/* Card 1: Posting & Safety */}
          <div className={`${cardClass} space-y-3`}>
            <h2 className="text-sm font-bold">Posting & Safety</h2>

            <label className="flex cursor-pointer items-start gap-2.5 rounded-lg border border-border bg-page p-3">
              <input
                type="checkbox"
                className="mt-0.5 shrink-0"
                disabled={busy}
                checked={Boolean(settings.requirePostApproval)}
                onChange={(e) =>
                  saveSettingsPatch(
                    { requirePostApproval: e.target.checked },
                    e.target.checked
                      ? 'Post approval enabled — new non-mod posts will wait in Pending.'
                      : 'Post approval disabled — new posts publish immediately.'
                  )
                }
              />
              <span className="text-xs leading-relaxed">
                <strong className="block text-text">Require post approval</strong>
                <span className="text-muted">Non-moderator posts wait in Pending queue before going live</span>
              </span>
            </label>

            <div className="rounded-lg border border-border bg-page">
              <button
                type="button"
                aria-expanded={showAutoFilters}
                onClick={() => setShowAutoFilters((v) => !v)}
                className="flex w-full items-center justify-between gap-2 p-3 text-left"
              >
                <span className="text-xs">
                  <strong className="block text-text">Auto-Filters</strong>
                  <span className="text-muted">
                    {settings.safetyFilters?.bannedWords?.length ?? 0} banned word{(settings.safetyFilters?.bannedWords?.length ?? 0) === 1 ? '' : 's'}
                    {' · '}Min age {settings.safetyFilters?.minAccountAgeDays ?? 0}d
                    {' · '}Min karma {settings.safetyFilters?.minKarma ?? 0}
                    {' · '}Action: {settings.safetyFilters?.action === 'remove' ? 'Remove' : 'Flag'}
                  </span>
                </span>
                {showAutoFilters ? <ChevronUp size={15} className="shrink-0 text-muted" /> : <ChevronDown size={15} className="shrink-0 text-muted" />}
              </button>

              {showAutoFilters && (
                <div className="space-y-3 border-t border-border p-3">
                  <div>
                    <label className="mb-1 block text-xs font-semibold">Banned Words (comma-separated)</label>
                    <input
                      type="text"
                      value={bannedWordsText}
                      onChange={(e) => setBannedWordsText(e.target.value)}
                      placeholder="spamlink, scam, giveaway..."
                      className={inputClass}
                    />
                  </div>
                  <div className="grid gap-3 sm:grid-cols-3">
                    <div>
                      <label className="mb-1 block text-xs font-semibold">Min Age (days)</label>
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
                        <option value="flag">Flag (Reported queue)</option>
                        <option value="remove">Remove</option>
                      </select>
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={busy}
                    className={primaryBtnClass}
                    onClick={() => {
                      const bannedWords = bannedWordsText.split(',').map((w) => w.trim()).filter(Boolean)
                      saveSettingsPatch(
                        { safetyFilters: { ...settings.safetyFilters, bannedWords } },
                        'Auto-filters saved.'
                      )
                    }}
                  >
                    Save Filters
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Card 2: Community Rules */}
          <div className={`${cardClass} space-y-3`}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <h2 className="text-sm font-bold">Community Rules</h2>
                <span className="rounded-full bg-surface-hover px-2 py-0.5 text-[11px] font-semibold text-muted">
                  {settings.rules.length}
                </span>
              </div>
              <button
                type="button"
                className={showAddRule ? btnClass : primaryBtnClass}
                onClick={() => setShowAddRule((v) => !v)}
              >
                {showAddRule ? 'Cancel' : '+ Add Rule'}
              </button>
            </div>

            {showAddRule && (
              <div className="space-y-2 rounded-lg border border-border bg-page p-3">
                <input
                  type="text"
                  placeholder="Rule title"
                  value={newRule.title}
                  onChange={(e) => setNewRule({ ...newRule, title: e.target.value })}
                  className={inputClass}
                />
                <input
                  type="text"
                  placeholder="Short description (optional)"
                  value={newRule.description}
                  onChange={(e) => setNewRule({ ...newRule, description: e.target.value })}
                  className={inputClass}
                />
                {settings.removalReasons.length > 0 && (
                  <select
                    className={inputClass}
                    value={newRule.removalReasonId}
                    onChange={(e) => setNewRule({ ...newRule, removalReasonId: e.target.value })}
                  >
                    <option value="">Link removal reason (optional)</option>
                    {settings.removalReasons.map((r) => (
                      <option key={r.id} value={r.id}>{r.title}</option>
                    ))}
                  </select>
                )}
                <div className="flex gap-2">
                  <button
                    type="button"
                    disabled={busy || !newRule.title.trim()}
                    className={primaryBtnClass}
                    onClick={() => {
                      const updated = [...settings.rules, { ...newRule, title: newRule.title.trim() }]
                      setNewRule({ title: '', description: '', removalReasonId: '' })
                      setShowAddRule(false)
                      saveSettingsPatch({ rules: updated }, 'Rule added.')
                    }}
                  >
                    Save
                  </button>
                  <button
                    type="button"
                    className={btnClass}
                    onClick={() => {
                      setNewRule({ title: '', description: '', removalReasonId: '' })
                      setShowAddRule(false)
                    }}
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}

            {settings.rules.length > 0 ? (
              <ul className="space-y-2">
                {settings.rules.map((r, idx) => (
                  <li key={idx} className="flex items-start justify-between gap-2 rounded-lg border border-border p-2.5 text-xs">
                    <div className="min-w-0">
                      <p className="font-semibold">{idx + 1}. {r.title}</p>
                      {r.description && <p className="mt-0.5 text-muted">{r.description}</p>}
                    </div>
                    <button
                      type="button"
                      disabled={busy}
                      className={btnClass}
                      onClick={() => saveSettingsPatch({ rules: settings.rules.filter((_, i) => i !== idx) }, 'Rule removed.')}
                    >
                      Delete
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-xs text-muted">No rules yet.</p>
            )}
          </div>

          {/* Card 3: Removal Reasons */}
          <div className={`${cardClass} space-y-3`}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <h2 className="text-sm font-bold">Removal Reasons</h2>
                <span className="rounded-full bg-surface-hover px-2 py-0.5 text-[11px] font-semibold text-muted">
                  {settings.removalReasons.length}
                </span>
              </div>
              <button
                type="button"
                className={showAddReason ? btnClass : primaryBtnClass}
                onClick={() => setShowAddReason((v) => !v)}
              >
                {showAddReason ? 'Cancel' : '+ Add Reason'}
              </button>
            </div>

            {showAddReason && (
              <div className="space-y-2 rounded-lg border border-border bg-page p-3">
                <input
                  type="text"
                  placeholder="Template title (e.g. No Self-Promotion)"
                  value={newReason.title}
                  onChange={(e) => setNewReason({ ...newReason, title: e.target.value })}
                  className={inputClass}
                />
                <textarea
                  rows={2}
                  placeholder="Message sent when removing content..."
                  value={newReason.message}
                  onChange={(e) => setNewReason({ ...newReason, message: e.target.value })}
                  className={inputClass}
                />
                <div className="flex gap-2">
                  <button
                    type="button"
                    disabled={busy || !newReason.title.trim() || !newReason.message.trim()}
                    className={primaryBtnClass}
                    onClick={() => {
                      const updated = [...settings.removalReasons, { id: crypto.randomUUID(), ...newReason }]
                      setNewReason({ title: '', message: '' })
                      setShowAddReason(false)
                      saveSettingsPatch({ removalReasons: updated }, 'Removal reason saved.')
                    }}
                  >
                    Save
                  </button>
                  <button
                    type="button"
                    className={btnClass}
                    onClick={() => {
                      setNewReason({ title: '', message: '' })
                      setShowAddReason(false)
                    }}
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}

            {settings.removalReasons.length > 0 ? (
              <ul className="space-y-2">
                {settings.removalReasons.map((r) => (
                  <li key={r.id} className="flex items-start justify-between gap-2 rounded-lg border border-border p-2.5 text-xs">
                    <div className="min-w-0">
                      <p className="font-semibold">{r.title}</p>
                      <p className="mt-0.5 text-muted">{r.message}</p>
                    </div>
                    <button
                      type="button"
                      disabled={busy}
                      className={btnClass}
                      onClick={() => saveSettingsPatch({ removalReasons: settings.removalReasons.filter((x) => x.id !== r.id) }, 'Removal reason deleted.')}
                    >
                      Delete
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-xs text-muted">No saved removal reasons yet.</p>
            )}
          </div>

          {/* Card 4: Flairs */}
          <div className={`${cardClass} space-y-4`}>
            <h2 className="text-sm font-bold">Flairs</h2>

            <div className="space-y-2.5">
              <p className="text-xs font-semibold text-muted">Post Flairs</p>
              {settings.postFlairs.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {settings.postFlairs.map((f) => (
                    <span key={f.id} className="inline-flex items-center gap-1.5 rounded-full border border-border px-2.5 py-1 text-xs font-semibold">
                      <span className="size-2.5 rounded-full" style={{ backgroundColor: f.color }} />
                      {f.text}
                      <button
                        type="button"
                        aria-label={`Remove ${f.text} flair`}
                        disabled={busy}
                        onClick={() => saveSettingsPatch({ postFlairs: settings.postFlairs.filter((x) => x.id !== f.id) }, 'Flair removed.')}
                      >
                        ×
                      </button>
                    </span>
                  ))}
                </div>
              )}
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  placeholder="New post flair (e.g. Discussion)"
                  value={newPostFlair.text}
                  onChange={(e) => setNewPostFlair({ ...newPostFlair, text: e.target.value })}
                  className={inputClass}
                />
                <input
                  type="color"
                  aria-label="Post flair color"
                  value={newPostFlair.color}
                  onChange={(e) => setNewPostFlair({ ...newPostFlair, color: e.target.value })}
                  className="h-9 w-11 shrink-0 rounded border border-border"
                />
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
                  Add
                </button>
              </div>
            </div>

            <div className="space-y-2.5 border-t border-border pt-4">
              <p className="text-xs font-semibold text-muted">User Flairs</p>
              {settings.userFlairs.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {settings.userFlairs.map((f) => (
                    <span key={f.id} className="inline-flex items-center gap-1.5 rounded-full border border-border px-2.5 py-1 text-xs font-semibold">
                      <span className="size-2.5 rounded-full" style={{ backgroundColor: f.color }} />
                      {f.text}
                      <button
                        type="button"
                        aria-label={`Remove ${f.text} user flair`}
                        disabled={busy}
                        onClick={() => saveSettingsPatch({ userFlairs: settings.userFlairs.filter((x) => x.id !== f.id) }, 'User flair removed.')}
                      >
                        ×
                      </button>
                    </span>
                  ))}
                </div>
              )}
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  placeholder="New user flair (e.g. Verified Dev)"
                  value={newUserFlair.text}
                  onChange={(e) => setNewUserFlair({ ...newUserFlair, text: e.target.value })}
                  className={inputClass}
                />
                <input
                  type="color"
                  aria-label="User flair color"
                  value={newUserFlair.color}
                  onChange={(e) => setNewUserFlair({ ...newUserFlair, color: e.target.value })}
                  className="h-9 w-11 shrink-0 rounded border border-border"
                />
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
                  Add
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 4. ANALYTICS */}
      {section === 'analytics' && (
        <ModAnalyticsTab key={analyticsRefreshKey} communityName={name} />
      )}

      {/* 5. MOD LOG */}
      {section === 'logs' && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-bold">Audit / Mod Log</h2>
            <input
              type="text"
              placeholder="Filter by action (e.g. remove_post)..."
              value={logActionFilter}
              onChange={(e) => setLogActionFilter(e.target.value)}
              className="min-h-8 rounded-lg border border-border bg-surface px-3 py-1 text-xs outline-none focus:border-primary"
            />
          </div>
          {logsLoading ? (
            <p role="status" className={`${cardClass} text-sm text-muted`}>Loading moderation log...</p>
          ) : (
            <div className="space-y-2">
              {logs.map((log) => (
                <div key={log.id} className={`${cardClass} flex flex-wrap items-start justify-between gap-2 text-xs`}>
                  <div className="min-w-0 space-y-0.5">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="rounded bg-surface-hover px-2 py-0.5 font-semibold">{log.action}</span>
                      <span className="font-semibold">u/{log.moderator}</span>
                      <span className="text-muted">→ {log.targetLabel || log.targetId}</span>
                    </div>
                    {log.reason && <p className="text-muted">Reason: {log.reason}</p>}
                  </div>
                  <time className="shrink-0 text-muted">{new Date(log.createdAt).toLocaleString()}</time>
                </div>
              ))}
              {!logs.length && (
                <p className={`${cardClass} text-sm text-muted`}>No moderation actions logged yet.</p>
              )}
            </div>
          )}
        </div>
      )}
    </section>
  )
}
