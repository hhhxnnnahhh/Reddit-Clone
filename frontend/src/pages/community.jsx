import { useState, useEffect } from 'react'
import { Link, useParams } from 'react-router-dom'
import PostList from '../features/posts/PostList'
import { usePostListQuery } from '../features/posts/usePosts'
import { useAuth } from '../features/auth/AuthContext'
import { refreshCommunities, useCommunityRequest } from '../features/communities/useCommunities'
import { CommunityMembership } from '../features/communities/CommunityCard'
import { livePost } from '../services/postApi'

const buttonClass = 'inline-flex min-h-9 items-center rounded-lg border border-border px-3 text-sm font-semibold hover:bg-surface-hover'

function CommunityContent({ community, user }) {
  const [modMode, setModMode] = useState(false)
  const [modStatus, setModStatus] = useState('all')
  const { page, sort } = usePostListQuery('new')
  const isModerator = Boolean(user && community.isModerator)
  const modParams = isModerator && modMode ? `&includeRemoved=true&status=${modStatus}` : ''
  const postsEndpoint = `/communities/${encodeURIComponent(community.name)}/posts?sort=${sort}&page=${page}&limit=5${modParams}`
  const postsRequest = useCommunityRequest(postsEndpoint, user?.id)
  const posts = (postsRequest.data?.posts ?? []).map(livePost)
  const postFlairs = postsRequest.data?.community?.postFlairs ?? community.postFlairs ?? []
  const memberCount = community.membersCount ?? community.members ?? 0

  useEffect(() => {
    if (!community?.name) return
    try {
      const recent = JSON.parse(localStorage.getItem('recentCommunities')) || []
      const newCommunity = {
        name: community.name,
        image: community.avatar || '',
        link: `/community/${community.name}`,
      }
      const updated = [
        newCommunity,
        ...recent.filter((c) => c.name.toLowerCase() !== community.name.toLowerCase()),
      ].slice(0, 5)
      localStorage.setItem('recentCommunities', JSON.stringify(updated))
      window.dispatchEvent(new Event('recentCommunitiesUpdated'))
    } catch (err) {
      console.error('Failed to save recent community:', err)
    }
  }, [community.name, community.avatar])

  return (
    <section className="space-y-5">
      <header className="overflow-hidden rounded-xl border border-border bg-surface">
        {community.banner && <img className="h-28 w-full object-cover sm:h-40" src={community.banner} alt="" />}
        <div className="space-y-3 p-4">
          <div className="flex flex-wrap items-center gap-3">
            {community.avatar && <img className="size-12 rounded-full object-cover" src={community.avatar} alt="" />}
            <h1 className="text-2xl font-bold wrap-break-word">r/{community.name}</h1>
          </div>
          <p className="wrap-break-word text-muted">{community.description}</p>
          <p className="text-sm text-muted">{memberCount.toLocaleString()} members</p>
          <div className="flex flex-wrap items-start gap-2">
            <CommunityMembership community={community} user={user} />
            {user && <Link className={buttonClass} to={`/submit?community=${encodeURIComponent(community.name)}`}>Create post</Link>}
            {isModerator && (
              <>
                <button className={buttonClass} type="button" aria-pressed={modMode} onClick={() => setModMode(!modMode)}>
                  {modMode ? 'Exit moderator mode' : 'Moderator mode'}
                </button>
                <Link
                  className={buttonClass}
                  to={`/r/${encodeURIComponent(community.name)}/mod${(community.openReportsCount ?? 0) > 0 ? '?tab=reported' : ''}`}
                >
                  Mod Dashboard
                  {(community.openReportsCount ?? 0) > 0 && (
                    <span className="ml-1.5 rounded-full bg-rose-600 px-1.5 py-0.5 text-[11px] font-bold text-white">
                      {community.openReportsCount}
                    </span>
                  )}
                </Link>
              </>
            )}
          </div>
        </div>
      </header>
      <PostList
        posts={posts}
        user={user}
        allowModeration={isModerator && modMode}
        postFlairs={postFlairs}
        modFilter={isModerator && modMode ? { value: modStatus, onChange: setModStatus } : null}
        empty="There are no visible posts in this community."
        remote={{
          loading: postsRequest.loading,
          error: postsRequest.error,
          pagination: postsRequest.data?.pagination,
          refresh: refreshCommunities,
        }}
      />
    </section>
  )
}

export default function Community() {
  const { name } = useParams()
  const { user } = useAuth()
  const { data: community, error, loading } = useCommunityRequest(`/communities/${encodeURIComponent(name)}`, user?.id)

  if (loading) return <p role="status">Loading community...</p>
  if (error) return <p role="alert">{error}</p>
  if (!community) return <p role="alert">Community not found.</p>

  return <CommunityContent key={community.id} community={community} user={user} />
}
