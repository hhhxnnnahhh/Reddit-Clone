import { useState, useEffect } from 'react'
import { NavLink } from 'react-router-dom'
import {
  House,
  CircleArrowOutUpRight,
  Newspaper,
  Orbit,
  Gamepad2,
  Plus,
  Users,
  Search,
  Settings,
  ChevronUp,
  Menu,
  Info,
  Megaphone,
  Hexagon,
  ChartPie,
  CircleHelp,
  BookOpen,
  Briefcase,
  Mic,
  Rocket,
  Accessibility,
  List,
} from 'lucide-react'
import { usePosts } from '../features/posts/usePosts'

const mainLinks = [
  { to: '/', label: 'Home', icon: House },
  { to: '/popular', label: 'Popular', icon: CircleArrowOutUpRight },
  { to: '/news', label: 'News', icon: Newspaper },
  { to: '/communities', label: 'Explore', icon: Orbit },
  { to: '/games', label: 'Games', icon: Gamepad2 },
]

const resources = [
  { label: 'About Reddit', icon: Info, to: '/resources/about' },
  { label: 'Advertise', icon: Megaphone, to: '/resources/advertise' },
  { label: 'Developer Platform', icon: Hexagon, to: '/resources/developer-platform' },
  { label: 'Reddit Pro', icon: ChartPie, badge: 'BETA', to: '/resources/reddit-pro' },
  { label: 'Help', icon: CircleHelp, to: '/resources/help' },
  { label: 'Blog', icon: BookOpen, to: '/resources/blog' },
  { label: 'Careers', icon: Briefcase, to: '/resources/careers' },
  { label: 'Press', icon: Mic, href: 'https://www.redditinc.com/press' },
  { label: 'Best of Reddit', icon: Rocket, to: '/resources/best-of-reddit' },
]

const policies = [
  { label: 'Reddit Rules', icon: BookOpen, to: '/resources/rules' },
  { label: 'Privacy Policy', icon: BookOpen, to: '/resources/privacy' },
  { label: 'User Agreement', icon: BookOpen, href: 'https://www.redditinc.com/policies/user-agreement' },
  { label: 'Accessibility', icon: Accessibility, to: '/resources/accessibility' },
]

const rowClass = 'flex w-full items-center gap-3 rounded-lg px-4 py-3 text-left text-sm hover:bg-surface-hover'

function navLinkClass({ isActive }) {
  return `${rowClass} ${isActive ? 'bg-surface-hover font-bold' : ''}`
}

function Section({ title, children }) {
  const [open, setOpen] = useState(true)

  return (
    <div className="border-t border-border py-2">
      <button
        onClick={() => setOpen(!open)}
        className="flex w-full items-center justify-between px-4 py-3 text-xs font-medium uppercase tracking-widest text-muted"
      >
        {title}
        <ChevronUp size={16} className={open ? '' : 'rotate-180'} />
      </button>
      {open && children}
    </div>
  )
}

function ResourceRow({ item }) {
  const content = (
    <>
      <item.icon size={20} />
      <span>{item.label}</span>
      {item.badge && <span className="text-xs font-bold text-primary">{item.badge}</span>}
    </>
  )

  if (item.href) {
    return (
      <a href={item.href} target="_blank" rel="noreferrer" className={rowClass}>
        {content}
      </a>
    )
  }

  if (item.to) {
    return (
      <NavLink to={item.to} className={navLinkClass}>
        {content}
      </NavLink>
    )
  }

  return (
    <button type="button" className={rowClass}>
      {content}
    </button>
  )
}

function LeftSidebar({ open, onToggle }) {
  const { account } = usePosts()
  const [recentCommunities, setRecentCommunities] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('recentCommunities')) || []
    } catch {
      return []
    }
  })

  useEffect(() => {
    const syncRecent = () => {
      try {
        setRecentCommunities(JSON.parse(localStorage.getItem('recentCommunities')) || [])
      } catch {
        setRecentCommunities([])
      }
    }

    window.addEventListener('recentCommunitiesUpdated', syncRecent)
    window.addEventListener('storage', syncRecent)
    return () => {
      window.removeEventListener('recentCommunitiesUpdated', syncRecent)
      window.removeEventListener('storage', syncRecent)
    }
  }, [])

  return (
    <div className="relative hidden shrink-0 lg:block">
      {open && (
        <aside className="sticky top-14 h-[calc(100vh-3.5rem)] w-72 overflow-y-auto border-r border-border bg-page px-3 py-4">
          <nav className="flex flex-col gap-1 pb-3">
            {mainLinks.map((link) => (
              <NavLink key={link.to} to={link.to} end={link.to === '/'} className={navLinkClass}>
                <link.icon size={20} />
                {link.label}
              </NavLink>
            ))}
            <NavLink to="/communities/create" className={navLinkClass}>
              <Plus size={20} />
              Start a community
            </NavLink>
          </nav>

          <Section title="Search">
            <NavLink to="/search/users" className={navLinkClass}>
              <Users size={20} />
              Find people
            </NavLink>
            <NavLink to="/search/communities" className={navLinkClass}>
              <Search size={20} />
              Find communities
            </NavLink>
            <NavLink to="/search" end className={navLinkClass}>
              <Search size={20} />
              All results
            </NavLink>
          </Section>

          <Section title="Custom feeds">
            <NavLink to="/feeds" end className={navLinkClass}>
              <Plus size={20} />
              Browse Custom Feeds
            </NavLink>
            {account.customFeeds.map(({ id, name }) => (
              <NavLink key={id} to={`/feeds?feed=${id}`} className={rowClass}>
                <List size={20} />
                {name}
              </NavLink>
            ))}
          </Section>

          <Section title="Recent">
            {recentCommunities.length === 0 ? (
              <p className="px-4 py-2 text-sm text-muted">No recent communities yet.</p>
            ) : (
              recentCommunities.map((community) => (
                <NavLink
                  key={community.name}
                  to={community.link || `/community/${community.name}`}
                  className={navLinkClass}
                >
                  {community.image ? (
                    <img
                      src={community.image}
                      alt={community.name}
                      className="h-5 w-5 rounded-full object-cover"
                      onError={(e) => {
                        e.currentTarget.style.display = 'none'
                      }}
                    />
                  ) : (
                    <Users size={20} />
                  )}
                  <span className="truncate">r/{community.name}</span>
                </NavLink>
              ))
            )}
          </Section>

          <Section title="Communities">
            <NavLink to="/communities/manage" className={navLinkClass}>
              <Settings size={20} />
              Manage Communities
            </NavLink>
          </Section>

          <Section title="Resources">
            {resources.map((item) => (
              <ResourceRow key={item.label} item={item} />
            ))}
          </Section>

          <div className="border-t border-border py-2">
            {policies.map((item) => (
              <ResourceRow key={item.label} item={item} />
            ))}
          </div>

          <p className="px-4 pb-4 pt-2 text-xs text-muted">
            Reddit Clone © 2026. All rights reserved.
          </p>
        </aside>
      )}

      <button
        onClick={onToggle}
        aria-label="Toggle sidebar"
        className={`absolute top-6 z-10 flex h-9 w-9 items-center justify-center rounded-full border border-border bg-page hover:bg-surface-hover ${
          open ? '-right-[18px]' : 'left-2'
        }`}
      >
        <Menu size={18} />
      </button>
    </div>
  )
}

export default LeftSidebar
