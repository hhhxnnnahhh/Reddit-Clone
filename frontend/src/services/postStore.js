import { mockPosts } from '../data/mockPosts'
import { mockUsers } from '../data/mockUsers'
import { mockCommunities } from '../data/mockCommunities'
import { mockDrafts } from '../data/mockDrafts'
import { mockHiddenPosts, mockSavedPosts } from '../data/mockUserActivity'

export const postStorageKey = 'reddit.postData'
export const postChangeEvent = 'reddit:post-data-change'

export function postAccountId(user) {
  return user ? `me-${user.id}` : null
}

const seedPosts = [
  ...mockPosts.map((post) => ({
    ...post,
    authorName: mockUsers.find((user) => user.id === post.authorId)?.username || 'demo_user',
  })),
  {
    id: 'post-1',
    authorId: 'user-1',
    authorName: 'testuser',
    community: 'r/programming',
    title: 'What are your favorite programming languages?',
    content: "I'm currently learning web development and would love to hear which programming languages you enjoy using and why.",
    createdAt: '2026-11-25',
    upvotes: 12,
    commentsCount: 3,
  },
]

export const postCommunities = [...new Set([
  ...mockCommunities.map(({ name }) => `r/${name}`),
  ...seedPosts.map(({ community }) => community),
])].sort((a, b) => a.localeCompare(b))

function seedAccounts() {
  return {
    'me-1': {
      saved: mockSavedPosts.filter(({ userId }) => userId === 'me-1').map(({ postId }) => postId),
      hidden: mockHiddenPosts.filter(({ userId }) => userId === 'me-1').map(({ postId }) => postId),
      drafts: mockDrafts.filter(({ authorId }) => authorId === 'user1').map((draft) => ({
        ...draft,
        authorId: 'me-1',
      })),
      votes: {},
    },
  }
}

export function readPostData(snapshot) {
  try {
    if (snapshot) return JSON.parse(snapshot)
  } catch {
    // Reset invalid mock data to the starter fixtures.
  }
  return { posts: seedPosts, accounts: seedAccounts() }
}

export function getPostSnapshot() {
  return localStorage.getItem(postStorageKey)
}

export function getPostAccount(data, user) {
  return data.accounts[postAccountId(user)] || { saved: [], hidden: [], drafts: [], votes: {} }
}

function updatePostData(user, update) {
  const authorId = postAccountId(user)
  if (!authorId) throw new Error('Log in to manage posts.')

  const data = readPostData(getPostSnapshot())
  const account = getPostAccount(data, user)
  const result = update(data, account, authorId)
  data.accounts[authorId] = account
  localStorage.setItem(postStorageKey, JSON.stringify(data))
  window.dispatchEvent(new Event(postChangeEvent))
  return result
}

function togglePostList(user, postId, list) {
  updatePostData(user, (data, account) => {
    if (!data.posts.some(({ id }) => id === postId)) throw new Error('Post not found.')
    account[list] = account[list].includes(postId)
      ? account[list].filter((id) => id !== postId)
      : [postId, ...account[list]]
  })
}

export function toggleSavedPost(user, postId) {
  togglePostList(user, postId, 'saved')
}

export function toggleHiddenPost(user, postId) {
  togglePostList(user, postId, 'hidden')
}

export function validatePost(fields) {
  if (!postCommunities.includes(fields.community)) return 'Choose a community.'
  if (!fields.title.trim()) return 'Enter a title.'
  if (fields.title.trim().length > 300) return 'Use 300 characters or fewer in the title.'
  return ''
}

function postFields(fields) {
  return {
    title: fields.title.trim(),
    content: fields.content.trim(),
    community: fields.community,
  }
}

function findOwnedPost(data, postId, authorId) {
  const post = data.posts.find(({ id }) => id === postId)
  if (!post || post.authorId !== authorId) throw new Error('This post is unavailable for editing.')
  return post
}

export function publishPost(user, fields, draftId) {
  const error = validatePost(fields)
  if (error) throw new Error(error)

  return updatePostData(user, (data, account, authorId) => {
    if (draftId && !account.drafts.some(({ id }) => id === draftId)) throw new Error('Draft not found.')

    const post = {
      ...postFields(fields),
      id: crypto.randomUUID(),
      authorId,
      authorName: user.username,
      createdAt: new Date().toISOString(),
      upvotes: 0,
      commentsCount: 0,
    }
    data.posts = [post, ...data.posts]
    account.drafts = account.drafts.filter(({ id }) => id !== draftId)
    return post
  })
}

export function editPost(user, postId, fields) {
  return updatePostData(user, (data, account, authorId) => {
    const post = findOwnedPost(data, postId, authorId)
    const updatedFields = { ...fields, community: post.community }
    const error = validatePost(updatedFields)
    if (error) throw new Error(error)

    data.posts = data.posts.map((item) => item.id === postId
      ? { ...post, ...postFields(updatedFields), edited: true }
      : item)
  })
}

export function deletePost(user, postId) {
  updatePostData(user, (data, account, authorId) => {
    findOwnedPost(data, postId, authorId)
    data.posts = data.posts.filter(({ id }) => id !== postId)
    for (const entry of Object.values(data.accounts)) {
      entry.saved = entry.saved.filter((id) => id !== postId)
      entry.hidden = entry.hidden.filter((id) => id !== postId)
      delete entry.votes[postId]
    }
  })
}

export function savePostDraft(user, fields, draftId) {
  updatePostData(user, (data, account, authorId) => {
    if (draftId && !account.drafts.some(({ id }) => id === draftId)) throw new Error('Draft not found.')
    const draft = {
      ...postFields(fields),
      id: draftId || crypto.randomUUID(),
      authorId,
      updatedAt: new Date().toISOString().slice(0, 10),
    }
    account.drafts = [draft, ...account.drafts.filter(({ id }) => id !== draft.id)]
  })
}

export function deletePostDraft(user, draftId) {
  updatePostData(user, (data, account) => {
    account.drafts = account.drafts.filter(({ id }) => id !== draftId)
  })
}

export function setPostVote(user, postId, value) {
  if (![1, -1, 0].includes(value)) throw new Error('Invalid vote.')
  return updatePostData(user, (data, account) => {
    const post = data.posts.find(({ id }) => id === postId)
    if (!post) throw new Error('Post not found.')

    const score = post.upvotes + value - (account.votes[postId] ?? 0)
    account.votes[postId] = value
    data.posts = data.posts.map((item) => item.id === postId ? { ...post, upvotes: score } : item)
    return { score, userVote: value }
  })
}
