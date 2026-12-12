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
  Wifi,
  WifiOff,
} from 'lucide-react'
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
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
  'inline-flex min-h-8 items-center gap-1.5 rounded-lg border border-border px-2.5 py-1 text-xs font-semibold hover:bg-surface-hover disabled:opacity-50'
const primaryBtnClass =
  'inline-flex min-h-8 items-center gap-1.5 rounded-lg bg-primary px-3 py-1 text-xs font-semibold text-white hover:bg-primary-hover disabled:opacity-50'

const TIMEFRAMES = [
  { id: '7d', label: 'Last 7 Days' },
  { id: '30d', label: 'Last 30 Days' },
  { id: 'all', label: 'All Time' },
]

export default function ModAnalyticsTab({ communityName }) {
  const [range, setRange] = useState('30d')
  const [analytics, setAnalytics] = useState(null)
  const [health, setHealth] = useState(null)
  const [loading, setLoading] = useState(true)
  const [checkingHealth, setCheckingHealth] = useState(false)
  const [error, setError] = useState('')

  const encodedName = encodeURIComponent(communityName)

  const checkHealth = useCallback(async () => {
    setCheckingHealth(true)
    const start = performance.now()
    try {
      const { data } = await api.get(`/communities/${encodedName}/health`)
      const clientLatency = Math.round(performance.now() - start)
      setHealth({
        ...data,
        clientLatencyMs: clientLatency,
      })
    } catch (err) {
      setHealth({
        ok: false,
        status: 'unreachable',
        latencyMs: Math.round(performance.now() - start),
        message: err.response?.data?.message || 'Page Unreachable / Degraded',
      })
    } finally {
      setCheckingHealth(false)
    }
  }, [encodedName])

  const loadAnalytics = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const { data } = await api.get(`/communities/${encodedName}/analytics?range=${range}`)
      setAnalytics(data)
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load community analytics.')
    } finally {
      setLoading(false)
    }
  }, [encodedName, range])

  useEffect(() => {
    loadAnalytics()
  }, [loadAnalytics])

  useEffect(() => {
    checkHealth()
  }, [checkHealth])

  if (loading && !analytics) {
    return <p role="status" className={cardClass}>Loading Analytics & Community Health...</p>
  }

  if (error && !analytics) {
    return <p role="alert" className="rounded-lg border border-red-500/40 bg-red-500/10 p-3 text-sm">{error}</p>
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

  return (
    <div className="space-y-5">
      {/* 1. Community Health & Reachability Status Banner */}
      <div className={`flex flex-wrap items-center justify-between gap-3 rounded-xl border p-4 ${statusStyle}`}>
        <div className="flex items-center gap-3">
          {isReachable ? <CheckCircle2 size={22} /> : <WifiOff size={22} />}
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide opacity-80">
              Community Health & Reachability
            </p>
            <h2 className="text-lg font-bold">{overallStatus}</h2>
          </div>
        </div>
        <button
          type="button"
          disabled={checkingHealth}
          onClick={() => {
            checkHealth()
            loadAnalytics()
          }}
          className={btnClass}
        >
          <RefreshCw size={13} className={checkingHealth ? 'animate-spin' : ''} />
          {checkingHealth ? 'Checking...' : 'Re-check Health'}
        </button>
      </div>

      {/* KPI Summary Cards */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <div className={cardClass}>
          <div className="flex items-center justify-between text-xs text-muted">
            <span>Route Reachability</span>
            {isReachable ? <Wifi size={15} className="text-green-600" /> : <WifiOff size={15} className="text-red-500" />}
          </div>
          <p className="mt-2 text-lg font-bold">
            {isReachable ? 'HTTP 200 OK' : 'Unreachable'}
          </p>
          <p className="mt-0.5 text-xs text-muted">
            API latency: {health?.latencyMs ?? '--'} ms
          </p>
        </div>

        <div className={cardClass}>
          <div className="flex items-center justify-between text-xs text-muted">
            <span>Total Page Views</span>
            <Eye size={15} className="text-blue-500" />
          </div>
          <p className="mt-2 text-lg font-bold">{kpis.totalPageViews.toLocaleString()}</p>
          <p className="mt-0.5 text-xs text-muted">Tracked post visits</p>
        </div>

        <div className={cardClass}>
          <div className="flex items-center justify-between text-xs text-muted">
            <span>Interaction Rate</span>
            <Activity size={15} className="text-purple-500" />
          </div>
          <p className="mt-2 text-lg font-bold">{kpis.interactionRate} / post</p>
          <p className="mt-0.5 text-xs text-muted">
            {kpis.totalComments} comments · {kpis.totalVotes} votes
          </p>
        </div>

        <div className={cardClass}>
          <div className="flex items-center justify-between text-xs text-muted">
            <span>Active Members</span>
            <Users size={15} className="text-green-600" />
          </div>
          <p className="mt-2 text-lg font-bold">{kpis.activeMembers.toLocaleString()}</p>
          <p className="mt-0.5 text-xs text-muted">{kpis.totalPosts} posts in range</p>
        </div>

        <div className={cardClass}>
          <div className="flex items-center justify-between text-xs text-muted">
            <span>Pending Reports</span>
            <Flag size={15} className={kpis.pendingReports > 0 ? 'text-rose-500' : 'text-muted'} />
          </div>
          <p className="mt-2 text-lg font-bold">{kpis.pendingReports}</p>
          <p className="mt-0.5 text-xs text-muted">
            Avg resolve: {kpis.avgResolutionHours}h ({kpis.resolvedReportsCount} resolved)
          </p>
        </div>
      </div>

      {/* 2. Interactive Statistical Graphs */}
      <div className="grid gap-5 lg:grid-cols-3">
        {/* Engagement & Traffic Over Time (2 cols) */}
        <div className={`${cardClass} lg:col-span-2`}>
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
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

          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={timeline} margin={{ top: 10, right: 16, left: -12, bottom: 0 }}>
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

        {/* Content & Moderation Breakdown (1 col) */}
        <div className={cardClass}>
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-sm font-bold">Content & Moderation Breakdown</h3>
            <span className="inline-flex items-center gap-1 text-xs text-muted">
              <Clock size={13} /> {kpis.avgResolutionHours}h avg
            </span>
          </div>

          <div className="h-56 w-full">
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
                <Legend wrapperStyle={{ fontSize: 12 }} />
              </PieChart>
            </ResponsiveContainer>
          </div>

          <div className="mt-2 h-28 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={breakdown} margin={{ top: 4, right: 8, left: -20, bottom: 0 }}>
                <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="value" name="Posts" radius={[4, 4, 0, 0]}>
                  {breakdown.map((entry) => (
                    <Cell key={entry.name} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  )
}
