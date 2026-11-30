import { useMemo } from 'react'
import { usePosts } from '../features/posts/usePosts'
import { postAccountId } from '../services/postStore'

// Post karma = votes on the user's posts. Comment karma = votes on the user's comments.
export function calculateKarma(posts, comments, accountId) {
  let postKarma = 0
  let commentKarma = 0

  for (const post of posts) {
    if (post.authorId === accountId) postKarma += post.upvotes ?? 0
  }
  for (const comment of comments) {
    if (!comment.isDeleted && comment.author?._id === accountId) commentKarma += comment.score ?? 0
  }

  return { postKarma, commentKarma, total: postKarma + commentKarma }
}

// Karma of the logged-in user. It updates by itself whenever a vote changes.
export function useKarma() {
  const { posts, comments, user } = usePosts()
  const accountId = postAccountId(user)
  return useMemo(() => calculateKarma(posts, comments, accountId), [posts, comments, accountId])
}
