import { useState, useEffect } from 'react'
import { Link, useParams } from 'react-router-dom'
import PostList from '../features/posts/PostList'
import { usePosts } from '../features/posts/usePosts'
import { useCommunityApi, useCommunityRequest } from '../features/communities/useCommunities'
import { CommunityMembership } from '../features/communities/CommunityCard'
import { postAccountId } from '../services/postStore'

const buttonClass = 'inline-flex min-h-9 items-center rounded-lg border border-border px-3 text-sm font-semibold hover:bg-surface-hover'

function CommunityContent({ community, posts, user, account }) {
  const [modMode, setModMode] = useState(false)
  const isModerator = Boolean(user) && (community.isModerator ?? community.moderatorId === postAccountId(user))
  const visible = posts.filter((post) => post.community === `r/${community.name}` && (modMode || !account.hidden.includes(post.id)))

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
          <p className="text-sm text-muted">{community.members.toLocaleString()} members</p>
          <div className="flex flex-wrap items-start gap-2">
            <CommunityMembership community={community} user={user} account={account} />
            {user && <Link className={buttonClass} to={`/submit?community=${encodeURIComponent(community.name)}`}>Create post</Link>}
            {isModerator && (
              <button className={buttonClass} type="button" aria-pressed={modMode} onClick={() => setModMode(!modMode)}>
                {modMode ? 'Exit moderator mode' : 'Moderator mode'}
              </button>
            )}
          </div>
        </div>
      </header>
      {useCommunityApi && <CommunityDatabasePosts name={community.name} userId={user?.id} hasLocalPosts={visible.length > 0} />}
      {(!useCommunityApi || visible.length > 0) && <PostList posts={visible} account={account} user={user} allowModeration={isModerator && modMode} empty="There are no visible posts in this community." />}
    </section>
  )
}

function CommunityDatabasePosts({ name, userId, hasLocalPosts }) {
  const { data, loading, error } = useCommunityRequest(`/communities/${encodeURIComponent(name)}/posts`, userId)
  if (loading) return <p role="status">Loading community posts...</p>
  if (error) return <p role="alert">{error}</p>
  if (!data?.posts.length) return hasLocalPosts ? null : <p className="text-muted">No published posts yet.</p>
  return (
    <ul className="space-y-2" aria-label="Published community posts">
      {data.posts.map((post) => (
        <li key={post.id} className="rounded-xl border border-border bg-surface p-4">
          <Link className="font-semibold hover:underline" to={`/post/${post.id}`}>{post.title}</Link>
        </li>
      ))}
    </ul>
  )
}

export default function Community() {
  const { name } = useParams()
  const { posts, communities, account, user } = usePosts()
  const { data, error, loading } = useCommunityRequest(`/communities/${encodeURIComponent(name)}`, user?.id)
  const community = useCommunityApi ? data : communities.find((item) => item.name.toLowerCase() === name.toLowerCase())

  if (loading) return <p role="status">Loading community...</p>
  if (error) return <p role="alert">{error}</p>

  if (!community) return <p role="alert">Community not found.</p>

  return <CommunityContent key={community.id} community={community} posts={posts} user={user} account={account} />
}
