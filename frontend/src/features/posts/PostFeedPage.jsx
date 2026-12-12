import { Link } from 'react-router-dom'
import { Plus } from 'lucide-react'
import PostList from './PostList'
import { usePostListQuery } from './usePosts'
import { usePostApi } from './usePostApi'
import { livePost, postFlairs } from '../../services/postApi'
import { useAuth } from '../auth/AuthContext'

const lists = {
  home: { title: 'Home feed', empty: 'There are no visible posts in your feed.' },
  saved: { title: 'Saved posts', empty: 'Posts you save will appear here.' },
  hidden: { title: 'Hidden posts', empty: 'Posts you hide will appear here.' },
  popular: { title: 'Popular posts', empty: 'No popular posts yet.' },
  news: { title: 'Community news', empty: 'No posts in communities tagged News yet.' },
}

export default function PostFeedPage({ list = 'home', embedded = false }) {
  const { user } = useAuth()
  const defaultSort = list === 'popular' ? 'top' : 'new'
  const { page, sort, period, flair } = usePostListQuery(defaultSort, true)
  const apiList = list === 'saved' || list === 'hidden' ? list : 'feed'
  const query = new URLSearchParams({ list: apiList, sort, page, limit: 5 })
  if (sort === 'top') query.set('period', period)
  if (postFlairs.includes(flair)) query.set('flair', flair)
  if (list === 'news') query.set('topic', 'News')
  const remote = usePostApi(`/posts?${query}`)
  const visiblePosts = (remote.data?.posts ?? []).map(livePost)

  return (
    <section>
      {!embedded && <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
        <h1 className="text-2xl font-bold tracking-tight">{lists[list].title}</h1>
        {list === 'home' && user && (
          <Link to="/submit" className="inline-flex min-h-9 items-center gap-2 rounded-lg bg-primary px-3 text-sm font-semibold text-page hover:bg-primary-hover dark:text-text">
            <Plus size={16} /> Create post
          </Link>
        )}
      </div>}
      <PostList posts={visiblePosts} user={user} empty={lists[list].empty} defaultSort={defaultSort} enhanced remote={{ ...remote, pagination: remote.data?.pagination }} />
    </section>
  )
}
