import { useState } from 'react'
import { Link } from 'react-router-dom'
import api from '../../shared/api'
import { refreshCommunities, useCommunityApi } from './useCommunities'
import { communityPath, toggleCommunityMembership } from '../../services/postStore'

const buttonClass = 'inline-flex min-h-9 items-center rounded-lg border border-border px-3 text-sm font-semibold hover:bg-surface-hover'

export function CommunityMembership({ community, user, account }) {
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)
  const joined = useCommunityApi ? community.joined : account.joined.includes(community.id)

  async function toggle() {
    setError('')
    try {
      if (useCommunityApi) {
        setPending(true)
        await api.post(joined ? '/memberships/unjoin' : '/memberships/join', { communityId: community.id })
        refreshCommunities()
      } else {
        toggleCommunityMembership(user, community.id)
      }
    } catch (err) {
      setError(err.response?.data?.message || err.message)
    } finally {
      setPending(false)
    }
  }

  if (!user) return <Link to="/login" className={buttonClass}>Log in to join</Link>

  return (
    <div>
      <button type="button" className={buttonClass} onClick={toggle} disabled={pending}>
        {joined ? 'Leave' : 'Join'}
      </button>
      {error && <p role="alert" className="text-sm text-muted">{error}</p>}
    </div>
  )
}

export default function CommunityCard({ community, account, user }) {
  return (
    <article className="flex flex-wrap items-start justify-between gap-3 rounded-xl border border-border bg-surface p-4">
      <div className="flex min-w-0 flex-1 items-start gap-3">
        {community.avatar && <img className="size-9 shrink-0 rounded-full object-cover" src={community.avatar} alt="" />}
        <div className="min-w-0 wrap-break-word">
          <h3 className="font-semibold">
            <Link to={communityPath(community.name)} className="hover:underline">r/{community.name}</Link>
          </h3>
          <p className="text-sm text-muted">{community.description}</p>
          <p className="mt-1 text-xs text-muted">{community.members.toLocaleString()} members</p>
        </div>
      </div>
      <CommunityMembership community={community} account={account} user={user} />
    </article>
  )
}
