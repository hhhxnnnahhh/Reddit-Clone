import { Link } from 'react-router-dom'
import { Plus } from 'lucide-react'
import PostList from './PostList'
import { usePostListQuery, usePosts } from './usePosts'
import { usePostApi } from './usePostApi'
import { livePost, livePostsEnabled } from '../../services/postApi'

const lists = {
  home: { title: 'Home feed', empty: 'There are no visible posts in your feed.' },
  saved: { title: 'Saved posts', empty: 'Posts you save will appear here.' },
  hidden: { title: 'Hidden posts', empty: 'Posts you hide will appear here.' },
  popular: { title: 'Popular posts', empty: 'No popular posts yet.' },
  news: { title: 'Community news', empty: 'No posts in communities tagged News yet.' },
}

export default function PostFeedPage({ list = 'home' }) {
  const { posts, communities, account, user } = usePosts()
  const useLivePosts = livePostsEnabled && list !== 'news'
  const defaultSort = list === 'popular' ? 'top' : 'new'
  const { page, sort } = usePostListQuery(defaultSort)
  const apiList = list === 'saved' || list === 'hidden' ? list : 'feed'
  const remote = usePostApi(useLivePosts ? `/posts?list=${apiList}&sort=${sort}&page=${page}&limit=5` : null)
  const newsCommunities = new Set(communities.filter(({ topics }) => topics.includes('News')).map(({ name }) => `r/${name}`))
  const visiblePosts = useLivePosts ? (remote.data?.posts ?? []).map(livePost) : posts.filter((post) => {
    if (list === 'saved' || list === 'hidden') return account[list].includes(post.id)
    if (account.hidden.includes(post.id)) return false
    return list !== 'news' || newsCommunities.has(post.community)
  })

  return (
    <section>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
        <h1 className="text-2xl font-bold tracking-tight">{lists[list].title}</h1>
        {list === 'home' && user && (
          <Link to="/submit" className="inline-flex min-h-9 items-center gap-2 rounded-lg bg-primary px-3 text-sm font-semibold text-page hover:bg-primary-hover dark:text-text">
            <Plus size={16} /> Create post
          </Link>
        )}
      </div>
      <PostList posts={visiblePosts} account={account} user={user} empty={lists[list].empty} defaultSort={defaultSort} remote={useLivePosts ? { ...remote, pagination: remote.data?.pagination } : null} />
    </section>
  )
}
