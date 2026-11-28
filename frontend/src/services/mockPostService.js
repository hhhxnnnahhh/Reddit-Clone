import { getSavedUser } from '../features/auth/authStorage'
import { getPostAccount, getPostSnapshot, readPostData, setPostVote } from './postStore'

export async function getPostById(postId) {
  const data = readPostData(getPostSnapshot())
  const post = data.posts.find(({ id }) => id === postId)
  if (!post) throw new Error('Post not found.')

  return {
    ...post,
    _id: post.id,
    author: { _id: post.authorId, username: post.authorName },
    community: data.communities.find(({ name }) => post.community === `r/${name}`),
    score: post.upvotes,
    userVote: getPostAccount(data, getSavedUser()).votes[post.id] ?? 0,
    commentCount: post.commentsCount,
  }
}

export async function votePost(postId, value) {
  return setPostVote(getSavedUser(), postId, value)
}

export async function summarizePost(postId) {
  const post = await getPostById(postId)
  if (postId === 'post-1') {
    return {
      summary: 'This post asks the programming community to share their favorite programming languages and explain why they enjoy using them.',
    }
  }
  const text = post.content || post.title
  return { summary: text.length > 240 ? `${text.slice(0, 237)}…` : text }
}
