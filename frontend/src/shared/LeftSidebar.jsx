import { useState } from 'react'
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
  Megaphone,
  BookOpen,
  Mic,
  List,
} from 'lucide-react'
import { usePosts } from '../features/posts/usePosts'
import { communityPath } from '../services/postStore'

const mainLinks = [
  { to: '/', label: 'Home', icon: House },
  { to: '/popular', label: 'Popular', icon: CircleArrowOutUpRight },
  { to: '/news', label: 'News', icon: Newspaper },
  { to: '/communities', label: 'Explore', icon: Orbit },
  { to: '/games', label: 'Games', icon: Gamepad2 },
]

const resources = [
  { label: 'Press', icon: Mic, href: 'https://www.redditinc.com/press' },
  { label: 'User Agreement', icon: BookOpen, href: 'https://www.redditinc.com/policies/user-agreement' },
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
  return (
    <a href={item.href} target="_blank" rel="noreferrer" className={rowClass}>
      <item.icon size={20} />
      <span>{item.label}</span>
    </a>
  )
}

function LeftSidebar({ open, onToggle }) {
  const { account, communities } = usePosts()
  const recent = account.recentCommunities.flatMap((id) => {
    const community = communities.find((item) => item.id === id)
    return community ? [community] : []
  })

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
            <NavLink to="/feeds?new=1" className={rowClass}>
              <Plus size={20} />
              Create Custom Feed
            </NavLink>
            {account.customFeeds.map(({ id, name }) => (
              <NavLink key={id} to={`/feeds?feed=${id}`} className={rowClass}>
                <List size={20} />
                {name}
              </NavLink>
            ))}
          </Section>

          <Section title="Recent">
            {recent.map(({ id, name }) => (
              <NavLink key={id} to={communityPath(name)} className={navLinkClass}>r/{name}</NavLink>
            ))}
            {!recent.length && <p className="px-4 py-2 text-sm text-muted">No recent communities yet.</p>}
          </Section>

          <Section title="Communities">
            <NavLink to="/communities" className={navLinkClass}>
              <Settings size={20} />
              Manage Communities
            </NavLink>
          </Section>

          <Section title="Resources">
            <NavLink to="/advertise" className={navLinkClass}>
              <Megaphone size={20} />
              Advertise
            </NavLink>
            {resources.map((item) => (
              <ResourceRow key={item.label} item={item} />
            ))}
          </Section>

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
