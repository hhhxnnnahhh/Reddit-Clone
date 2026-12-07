import { Link } from 'react-router-dom'
import { Target, Users, TrendingUp, Image, MessageSquare, Video } from 'lucide-react'
import { useAuth } from '../features/auth/AuthContext'

const stats = [
  { value: '100K+', label: 'Active communities' },
  { value: '500M+', label: 'Monthly visitors' },
  { value: '82%', label: 'Users trust Reddit for decisions' },
]

const formats = [
  {
    icon: <Image size={28} className="text-primary" />,
    title: 'Image Ads',
    desc: 'Eye-catching visuals that appear natively in users\' feeds — desktop and mobile.',
  },
  {
    icon: <Video size={28} className="text-primary" />,
    title: 'Video Ads',
    desc: 'Autoplay videos that capture attention and drive engagement in the feed.',
  },
  {
    icon: <MessageSquare size={28} className="text-primary" />,
    title: 'Conversation Ads',
    desc: 'Start real discussions. Your ad appears as a post with a custom CTA button.',
  },
]

const steps = [
  { icon: <Target size={24} className="text-primary" />, title: 'Choose your audience', desc: 'Target by community, interest, location, or device.' },
  { icon: <Users size={24} className="text-primary" />, title: 'Set your budget', desc: 'Start from as little as $5 a day. No minimums.' },
  { icon: <TrendingUp size={24} className="text-primary" />, title: 'Measure results', desc: 'Track clicks, conversions, and reach in real time.' },
]

function AdvertisePage() {
  const { user } = useAuth()
  const draftPath = '/advertise/draft'
  const startPath = user ? draftPath : '/register'

  return (
    <div className="min-h-screen bg-page">
      {/* Hero */}
      <div className="bg-primary px-4 py-20 text-center text-white">
        <p className="mb-2 text-sm font-semibold uppercase tracking-widest opacity-80">Reddit for Business</p>
        <h1 className="mb-4 text-4xl font-extrabold leading-tight sm:text-5xl">
          Reach your people<br />on Reddit
        </h1>
        <p className="mx-auto mb-8 max-w-lg text-base opacity-90">
          Connect with highly engaged communities. Reddit users are passionate, curious, and ready to discover your brand.
        </p>
        <div className="flex flex-col items-center gap-3 sm:flex-row sm:justify-center">
          <Link
            to={startPath}
            state={user ? undefined : { from: draftPath }}
            className="rounded-full bg-white px-8 py-3 font-bold text-primary hover:bg-gray-100"
          >
            Get started — it&apos;s free
          </Link>
          <a
            href="#formats"
            className="rounded-full border-2 border-white px-8 py-3 font-bold text-white hover:bg-white/10"
          >
            See ad formats
          </a>
        </div>
      </div>

      {/* Stats */}
      <div className="border-b border-border bg-surface px-4 py-10">
        <div className="mx-auto flex max-w-3xl flex-wrap justify-center gap-10">
          {stats.map((s) => (
            <div key={s.label} className="text-center">
              <p className="text-3xl font-extrabold text-primary">{s.value}</p>
              <p className="mt-1 text-sm text-muted">{s.label}</p>
            </div>
          ))}
        </div>
      </div>

      {/* How it works */}
      <div className="px-4 py-14">
        <div className="mx-auto max-w-3xl">
          <h2 className="mb-8 text-center text-2xl font-bold">How it works</h2>
          <div className="grid gap-6 sm:grid-cols-3">
            {steps.map((step, i) => (
              <div key={step.title} className="rounded-xl border border-border bg-surface p-6">
                <div className="mb-3 flex items-center gap-3">
                  <span className="flex h-8 w-8 items-center justify-center rounded-full bg-surface-hover text-sm font-bold text-muted">
                    {i + 1}
                  </span>
                  {step.icon}
                </div>
                <h3 className="mb-1 font-bold">{step.title}</h3>
                <p className="text-sm text-muted">{step.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Ad formats */}
      <div id="formats" className="bg-surface px-4 py-14">
        <div className="mx-auto max-w-3xl">
          <h2 className="mb-2 text-center text-2xl font-bold">Ad formats</h2>
          <p className="mb-8 text-center text-sm text-muted">
            Native formats that fit naturally into the Reddit experience.
          </p>
          <div className="grid gap-6 sm:grid-cols-3">
            {formats.map((f) => (
              <div key={f.title} className="rounded-xl border border-border bg-page p-6">
                <div className="mb-3">{f.icon}</div>
                <h3 className="mb-2 font-bold">{f.title}</h3>
                <p className="text-sm text-muted">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* CTA */}
      <div className="px-4 py-16 text-center">
        <h2 className="mb-3 text-2xl font-bold">Ready to grow on Reddit?</h2>
        <p className="mb-6 text-muted">Create your first campaign in minutes.</p>
        <Link
          to={startPath}
          state={user ? undefined : { from: draftPath }}
          className="inline-block rounded-full bg-primary px-10 py-3 font-bold text-white hover:bg-primary-hover"
        >
          Start advertising
        </Link>
      </div>
    </div>
  )
}

export default AdvertisePage
