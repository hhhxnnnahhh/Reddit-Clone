import { mockPosts } from '../data/mockPosts'
import { mockUsers } from '../data/mockUsers'
import { mockCommunities } from '../data/mockCommunities'
import { mockDrafts } from '../data/mockDrafts'
import { mockHiddenPosts, mockSavedPosts } from '../data/mockUserActivity'
import { mockThreadComments } from '../data/mockThreadComments'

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

const seedCommunities = [
  ...mockCommunities.map((community) => ({
    ...community,
    topics: community.name === 'students'
      ? ['General', 'News']
      : ['Technology', 'Coding', ...(community.name === 'webdev' ? ['News'] : [])],
    moderatorId: community.name === 'programming' ? 'me-1' : null,
  })),
  ...['learnprogramming', 'reactjs'].map((name) => ({
    id: name,
    name,
    title: name === 'reactjs' ? 'React' : 'Learn Programming',
    description: name === 'reactjs' ? 'Discuss React and share what you build.' : 'Ask questions and share programming resources.',
    members: 0,
    topics: ['Technology', 'Coding'],
    moderatorId: null,
  })),
]

export function communityPath(name) {
  return `/community/${encodeURIComponent(name)}`
}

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
      commentVotes: {},
    },
  }
}

export function readPostData(snapshot) {
  let data
  try {
    data = JSON.parse(snapshot)
  } catch {
    // Reset invalid mock data to the starter fixtures.
  }
  const comments = data?.comments ?? mockThreadComments
  const counts = new Map()
  for (const comment of comments) {
    if (!comment.isDeleted) counts.set(comment.postId, (counts.get(comment.postId) ?? 0) + 1)
  }
  const posts = Array.isArray(data?.posts) ? data.posts : seedPosts
  return {
    posts: posts.map((post) => ({ ...post, commentsCount: counts.get(post.id) ?? 0 })),
    accounts: data?.accounts ?? seedAccounts(),
    communities: (data?.communities ?? seedCommunities).map((community) => {
      const seed = seedCommunities.find(({ id }) => id === community.id)
      return seed?.topics.includes('News')
        ? { ...community, topics: [...new Set([...community.topics, 'News'])] }
        : community
    }),
    comments,
    messages: data?.messages ?? [],
  }
}

export function getPostSnapshot() {
  return localStorage.getItem(postStorageKey)
}

export function getPostAccount(data, user) {
  return {
    saved: [],
    hidden: [],
    drafts: [],
    votes: {},
    commentVotes: {},
    joined: [],
    history: [],
    customFeeds: [],
    notifications: [],
    readSampleNotifications: [],
    adDraft: null,
    ...data.accounts[postAccountId(user)],
  }
}

export function updatePostData(user, update) {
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

function validatePost(fields, communities) {
  if (!communities.some(({ name }) => fields.community === `r/${name}`)) return 'Choose a community.'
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
  return updatePostData(user, (data, account, authorId) => {
    const error = validatePost(fields, data.communities)
    if (error) throw new Error(error)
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
    const error = validatePost(updatedFields, data.communities)
    if (error) throw new Error(error)

    data.posts = data.posts.map((item) => item.id === postId
      ? { ...post, ...postFields(updatedFields), edited: true }
      : item)
  })
}

export function deletePost(user, postId, asModerator = false) {
  updatePostData(user, (data, account, authorId) => {
    if (asModerator) {
      const post = data.posts.find(({ id }) => id === postId)
      const community = data.communities.find(({ name }) => post?.community === `r/${name}`)
      if (community?.moderatorId !== authorId) throw new Error('Only the community moderator can remove this post.')
    } else {
      findOwnedPost(data, postId, authorId)
    }
    data.accounts[authorId] = account
    data.posts = data.posts.filter(({ id }) => id !== postId)
    data.comments = data.comments.filter((comment) => comment.postId !== postId)
    for (const entry of Object.values(data.accounts)) {
      entry.saved = entry.saved?.filter((id) => id !== postId)
      entry.hidden = entry.hidden?.filter((id) => id !== postId)
      entry.history = entry.history?.filter(({ id }) => id !== postId)
      if (entry.votes) delete entry.votes[postId]
      entry.notifications = entry.notifications?.filter(({ to }) => to !== `/post/${postId}`)
      if (entry.commentVotes) {
        for (const key of Object.keys(entry.commentVotes)) {
          if (key.startsWith(`${postId}:`)) delete entry.commentVotes[key]
        }
      }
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

export function setCommentVote(user, postId, commentId, value) {
  if (![1, -1, 0].includes(value)) {
    throw new Error('Invalid vote.')
  }

  return updatePostData(user, (data, account) => {
    const comment = data.comments.find(
      (item) => item._id === commentId && item.postId === postId
    )

    if (!comment || comment.isDeleted) {
      throw new Error('Comment not found.')
    }

    const voteKey = `${postId}:${commentId}`
    const previousVote = account.commentVotes[voteKey] ?? 0
    const score = (comment.score ?? 0) + value - previousVote

    account.commentVotes[voteKey] = value

    data.comments = data.comments.map((item) =>
      item._id === commentId
        ? { ...item, score }
        : item
    )

    return { score, userVote: value }
  })
}

export function createCommunity(user, fields) {
  const name = fields.name.trim()
  if (!/^[a-zA-Z0-9_]{3,21}$/.test(name)) {
    throw new Error('Use 3–21 letters, numbers, or underscores for the community name.')
  }
  if (!fields.description.trim()) throw new Error('Enter a community description.')

  return updatePostData(user, (data, account, authorId) => {
    if (data.communities.some((community) => community.name.toLowerCase() === name.toLowerCase())) {
      throw new Error('That community name is already taken.')
    }
    const community = {
      ...fields,
      name,
      title: name,
      description: fields.description.trim(),
      id: crypto.randomUUID(),
      moderatorId: authorId,
      members: 1,
    }
    account.joined = [...account.joined, community.id]
    data.communities = [...data.communities, community]
    return community
  })
}

export function toggleCommunityMembership(user, communityId) {
  updatePostData(user, (data, account) => {
    const community = data.communities.find(({ id }) => id === communityId)
    if (!community) throw new Error('Community not found.')
    const joined = account.joined.includes(communityId)
    account.joined = joined ? account.joined.filter((id) => id !== communityId) : [...account.joined, communityId]
    data.communities = data.communities.map((item) => item.id === communityId
      ? { ...community, members: Math.max(0, community.members + (joined ? -1 : 1)) }
      : item)
  })
}

export function recordPostView(user, postId) {
  updatePostData(user, (data, account) => {
    if (!data.posts.some(({ id }) => id === postId)) return
    account.history = [
      { id: postId, viewedAt: new Date().toISOString() },
      ...account.history.filter(({ id }) => id !== postId),
    ].slice(0, 100)
  })
}

export function clearPostHistory(user) {
  updatePostData(user, (data, account) => {
    account.history = []
  })
}

export function updatePostComments(user, postId, update) {
  return updatePostData(user, (data, account, authorId) => {
    const post = data.posts.find(({ id }) => id === postId)
    if (!post) throw new Error('Post not found.')
    const community = data.communities.find(({ name }) => post.community === `r/${name}`)
    const thread = data.comments.filter((comment) => comment.postId === postId)
    const { comments, changed } = update(thread, community?.moderatorId === authorId)
    data.comments = [...data.comments.filter((comment) => comment.postId !== postId), ...comments]
    if (!thread.some(({ _id }) => _id === changed._id)) {
      const parent = thread.find(({ _id }) => _id === changed.parentCommentId)
      const recipient = parent?.author._id ?? post.authorId
      if (recipient !== authorId && recipient.startsWith('me-')) {
        addNotification(data, recipient, {
          type: 'comment',
          community: post.community,
          message: parent ? `u/${user.username} replied to your comment` : `u/${user.username} commented on your post`,
          to: `/post/${postId}`,
        })
      }
    }
    return changed
  })
}

export function addNotification(data, recipientId, fields) {
  const account = data.accounts[recipientId] ?? {}
  account.notifications = [
    { id: crypto.randomUUID(), ...fields, createdAt: new Date().toISOString(), read: false },
    ...(account.notifications ?? []),
  ].slice(0, 100)
  data.accounts[recipientId] = account
}
