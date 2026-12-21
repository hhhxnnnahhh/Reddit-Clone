import { useCallback, useEffect, useState } from 'react'
import {
  Activity,
  BarChart3,
  CheckCircle2,
  Clock,
  Eye,
  Flag,
  RefreshCw,
  Users,
  WifiOff,
} from 'lucide-react'
import {
  Area,
  AreaChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import api from '../shared/api'

const cardClass = 'rounded-xl border border-border bg-surface p-4'
const btnClass =
  'inline-flex min-h-8 items-center gap-1.5 rounded-lg border border-border bg-surface px-2.5 py-1 text-xs font-semibold hover:bg-surface-hover disabled:opacity-50'
const primaryBtnClass =
  'inline-flex min-h-8 items-center gap-1.5 rounded-lg bg-primary px-3 py-1 text-xs font-semibold text-white hover:bg-primary-hover disabled:opacity-50'

const TIMEFRAMES = [
  { id: '7d', label: 'Last 7 Days' },
  { id: '30d', label: 'Last 30 Days' },
  { id: 'all', label: 'All Time' },
]

function isCanceled(err) {
  return err?.code === 'ERR_CANCELED' || err?.name === 'CanceledError' || err?.name === 'AbortError'
}

export default function ModAnalyticsTab({ communityName }) {
  const [range, setRange] = useState('30d')
  const [analytics, setAnalytics] = useState(null)
  const [health, setHealth] = useState(null)
  const [loading, setLoading] = useState(true)
  const [checkingHealth, setCheckingHealth] = useState(false)
  const [error, setError] = useState('')

  const encodedName = encodeURIComponent(communityName)

  const checkHealth = useCallback(async (signal) => {
    setCheckingHealth(true)
    const start = performance.now()
    try {
      const { data } = await api.get(`/communities/${encodedName}/health`, { signal })
      setHealth({
        ...data,
        clientLatencyMs: Math.round(performance.now() - start),
      })
    } catch (err) {
      if (isCanceled(err)) return
      setHealth({
        ok: false,
        status: 'unreachable',
        latencyMs: Math.round(performance.now() - start),
        message: err.response?.data?.message || 'Page Unreachable / Degraded',
      })
    } finally {
      if (!signal?.aborted) {
        setCheckingHealth(false)
      }
    }
  }, [encodedName])

  const loadAnalytics = useCallback(async (signal) => {
    setLoading(true)
    setError('')
    try {
      const { data } = await api.get(`/communities/${encodedName}/analytics?range=${range}`, { signal })
      setAnalytics(data)
    } catch (err) {
      if (isCanceled(err)) return
      setError(err.response?.data?.message || 'Failed to load community analytics.')
    } finally {
      if (!signal?.aborted) {
        setLoading(false)
      }
    }
  }, [encodedName, range])

  useEffect(() => {
    const controller = new AbortController()
    loadAnalytics(controller.signal)
    return () => controller.abort()
  }, [loadAnalytics])

  useEffect(() => {
    const controller = new AbortController()
    checkHealth(controller.signal)
    return () => controller.abort()
  }, [checkHealth])

  if (loading && !analytics) {
    return <p role="status" className={`${cardClass} text-sm text-muted`}>Loading Analytics & Community Health...</p>
  }

  if (error && !analytics) {
    return (
      <div className="space-y-3">
        <p role="alert" className="rounded-xl border border-red-500/40 bg-red-500/10 p-4 text-sm text-red-600 dark:text-red-400">
          {error}
        </p>
        <button
          type="button"
          className={primaryBtnClass}
          onClick={() => {
            checkHealth()
            loadAnalytics()
          }}
        >
          <RefreshCw size={13} /> Retry
        </button>
      </div>
    )
  }

  const isReachable = health?.ok === true
  const overallStatus = !health
    ? 'Checking...'
    : !isReachable
      ? 'Page Unreachable / Degraded'
      : analytics?.healthStatus || 'Healthy & Interactive'

  const statusStyle =
    overallStatus === 'Healthy & Interactive'
      ? 'border-green-500/40 bg-green-500/10 text-green-700 dark:text-green-400'
      : overallStatus === 'Low Activity'
        ? 'border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-400'
        : 'border-red-500/40 bg-red-500/10 text-red-700 dark:text-red-400'

  const kpis = analytics?.kpis || {
    totalPosts: 0,
    totalComments: 0,
    totalVotes: 0,
    totalPageViews: 0,
    interactionRate: 0,
    activeMembers: 0,
    pendingReports: 0,
    avgResolutionHours: 0,
    resolvedReportsCount: 0,
  }

  const breakdown = analytics?.moderationBreakdown || []
  const timeline = analytics?.timeline || []
  const breakdownTotal = breakdown.reduce((sum, item) => sum + (item.value || 0), 0)

  return (
    <div className="space-y-4">
      {/* Health & Reachability Banner */}
      <div className={`flex flex-wrap items-center justify-between gap-3 rounded-xl border p-4 ${statusStyle}`}>
        <div className="flex items-center gap-3">
          {isReachable ? <CheckCircle2 size={20} className="shrink-0" /> : <WifiOff size={20} className="shrink-0" />}
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wide opacity-80">
              Community Health & Reachability
            </p>
            <h2 className="text-base font-bold">{overallStatus}</h2>
            <p className="text-xs opacity-90">
              {health
                ? `${isReachable ? 'HTTP 200 OK' : 'Unreachable'} · API latency: ${health.latencyMs ?? '--'} ms`
                : 'Checking community endpoint...'}
            </p>
          </div>
        </div>
        <button
          type="button"
          disabled={checkingHealth || loading}
          onClick={() => {
            checkHealth()
            loadAnalytics()
          }}
          className={btnClass}
        >
          <RefreshCw size={13} className={checkingHealth || loading ? 'animate-spin' : ''} />
          {checkingHealth ? 'Checking...' : 'Re-check Health'}
        </button>
      </div>

      {error && (
        <p role="alert" className="rounded-lg border border-red-500/40 bg-red-500/10 px-3 py-2 text-xs text-red-600 dark:text-red-400">
          {error}
        </p>
      )}

      {/* 2x2 Core KPI Grid */}
      <div className="grid grid-cols-2 gap-3">
        <div className={cardClass}>
          <div className="flex items-center justify-between text-xs text-muted">
            <span>Page Views</span>
            <Eye size={15} className="text-blue-500" />
          </div>
          <p className="mt-1.5 text-xl font-bold">{kpis.totalPageViews.toLocaleString()}</p>
          <p className="mt-0.5 text-xs text-muted">Tracked post visits</p>
        </div>

        <div className={cardClass}>
          <div className="flex items-center justify-between text-xs text-muted">
            <span>Interaction Rate</span>
            <Activity size={15} className="text-purple-500" />
          </div>
          <p className="mt-1.5 text-xl font-bold">{kpis.interactionRate} / post</p>
          <p className="mt-0.5 text-xs text-muted">
            {kpis.totalComments} comments · {kpis.totalVotes} votes
          </p>
        </div>

        <div className={cardClass}>
          <div className="flex items-center justify-between text-xs text-muted">
            <span>Active Members</span>
            <Users size={15} className="text-green-600" />
          </div>
          <p className="mt-1.5 text-xl font-bold">{kpis.activeMembers.toLocaleString()}</p>
          <p className="mt-0.5 text-xs text-muted">{kpis.totalPosts} posts in range</p>
        </div>

        <div className={cardClass}>
          <div className="flex items-center justify-between text-xs text-muted">
            <span>Pending Reports</span>
            <Flag size={15} className={kpis.pendingReports > 0 ? 'text-rose-500' : 'text-muted'} />
          </div>
          <p className="mt-1.5 text-xl font-bold">{kpis.pendingReports}</p>
          <p className="mt-0.5 text-xs text-muted">
            Avg resolve: {kpis.avgResolutionHours}h ({kpis.resolvedReportsCount} resolved)
          </p>
        </div>
      </div>

      {/* Stacked Charts */}
      <div className="space-y-4">
        {/* Card 1: Engagement & Traffic Over Time */}
        <div className={cardClass}>
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <BarChart3 size={16} className="text-primary" />
              <h3 className="text-sm font-bold">Engagement & Traffic Over Time</h3>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {TIMEFRAMES.map((tf) => (
                <button
                  key={tf.id}
                  type="button"
                  onClick={() => setRange(tf.id)}
                  className={range === tf.id ? primaryBtnClass : btnClass}
                >
                  {tf.label}
                </button>
              ))}
            </div>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={timeline} margin={{ top: 10, right: 12, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                <XAxis dataKey="date" tick={{ fontSize: 11 }} tickFormatter={(v) => v.slice(5)} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Area type="monotone" dataKey="views" name="Page Views" stroke="#8b5cf6" fill="#8b5cf6" fillOpacity={0.2} />
                <Area type="monotone" dataKey="posts" name="New Posts" stroke="#ff4500" fill="#ff4500" fillOpacity={0.25} />
                <Area type="monotone" dataKey="comments" name="Comments" stroke="#16a34a" fill="#16a34a" fillOpacity={0.2} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Card 2: Content & Moderation Breakdown */}
        <div className={cardClass}>
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-bold">Content & Moderation Breakdown</h3>
            <span className="inline-flex items-center gap-1 text-xs text-muted">
              <Clock size={13} /> {kpis.avgResolutionHours}h avg resolution
            </span>
          </div>

          <div className="grid grid-cols-1 items-center gap-4 sm:grid-cols-2">
            <div className="h-52 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={breakdown}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={45}
                    outerRadius={75}
                    paddingAngle={3}
                  >
                    {breakdown.map((entry) => (
                      <Cell key={entry.name} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>

            <div className="space-y-2">
              {breakdown.map((entry) => {
                const pct = breakdownTotal > 0 ? Math.round(((entry.value || 0) / breakdownTotal) * 100) : 0
                return (
                  <div
                    key={entry.name}
                    className="flex items-center justify-between rounded-lg border border-border bg-page px-3 py-2 text-xs"
                  >
                    <span className="flex items-center gap-2 font-semibold">
                      <span className="size-2.5 rounded-full" style={{ backgroundColor: entry.color }} />
                      {entry.name}
                    </span>
                    <span className="text-muted">
                      <strong className="text-text">{entry.value ?? 0}</strong> ({pct}%)
                    </span>
                  </div>
                )
              })}
              {!breakdown.length && (
                <p className="text-xs text-muted">No post data in this timeframe.</p>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
