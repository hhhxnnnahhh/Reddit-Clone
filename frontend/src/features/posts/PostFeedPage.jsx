import { Link } from 'react-router-dom'
import { Plus } from 'lucide-react'
import PostList from './PostList'
import { usePosts } from './usePosts'

const lists = {
  home: { title: 'Home feed', empty: 'There are no visible posts in your feed.' },
  saved: { title: 'Saved posts', empty: 'Posts you save will appear here.' },
  hidden: { title: 'Hidden posts', empty: 'Posts you hide will appear here.' },
}

export default function PostFeedPage({ list = 'home' }) {
  const { posts, account, user } = usePosts()
  const visiblePosts = list === 'home'
    ? posts.filter(({ id }) => !account.hidden.includes(id))
    : posts.filter(({ id }) => account[list].includes(id))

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
      <PostList posts={visiblePosts} account={account} user={user} empty={lists[list].empty} />
    </section>
  )
}
