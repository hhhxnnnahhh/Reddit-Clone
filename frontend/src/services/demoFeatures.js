import { mockNotifications } from '../data/mockNotifications'
import { getProfiles } from './profileDirectory'
import { addNotification, postAccountId, updatePostData } from './postStore'

export function saveCustomFeed(user, fields, feedId) {
  const name = fields.name.trim()
  if (!name || name.length > 50) throw new Error('Enter a feed name up to 50 characters.')
  return updatePostData(user, (data, account) => {
    const communityIds = [...new Set(fields.communityIds)].filter((id) =>
      data.communities.some((community) => community.id === id),
    )
    if (!communityIds.length) throw new Error('Choose at least one community.')
    if (feedId && !account.customFeeds.some(({ id }) => id === feedId)) throw new Error('Feed not found.')
    const feed = { id: feedId ?? crypto.randomUUID(), name, communityIds }
    account.customFeeds = feedId
      ? account.customFeeds.map((item) => item.id === feedId ? feed : item)
      : [...account.customFeeds, feed]
    return feed
  })
}

export function deleteCustomFeed(user, feedId) {
  updatePostData(user, (_, account) => {
    account.customFeeds = account.customFeeds.filter(({ id }) => id !== feedId)
  })
}

export function sendMessage(user, recipientId, content) {
  const recipient = getProfiles().find(({ id }) => id === recipientId && id.startsWith('me-'))
  if (!recipient || recipientId === postAccountId(user)) throw new Error('Choose another registered account.')
  const text = content.trim()
  if (!text || text.length > 1000) throw new Error('Enter a message up to 1,000 characters.')

  updatePostData(user, (data, _, authorId) => {
    data.messages = [...data.messages, {
      id: crypto.randomUUID(),
      authorId,
      recipientId,
      text,
      createdAt: new Date().toISOString(),
    }]
    addNotification(data, recipientId, {
      type: 'message',
      message: `New message from u/${user.username}`,
      to: `/chat?with=${encodeURIComponent(user.username)}`,
    })
  })
}

export function getDemoNotifications(account, user) {
  const received = account.notifications.map(({ id, type, community, message, to, read, createdAt }) => ({
    id,
    type,
    community,
    text: message,
    link: to,
    read,
    time: new Date(createdAt).toLocaleString(),
  }))
  const samples = user?.username === 'demo_user'
    ? mockNotifications.map((item) => ({ ...item, read: item.read || account.readSampleNotifications.includes(item.id) }))
    : []
  return [...received, ...samples]
}

export function readNotifications(user, notificationId) {
  updatePostData(user, (_, account) => {
    account.notifications = account.notifications.map((item) =>
      !notificationId || item.id === notificationId ? { ...item, read: true } : item,
    )
    if (user.username === 'demo_user') {
      const sampleIds = mockNotifications.filter(({ id }) => !notificationId || id === notificationId).map(({ id }) => id)
      account.readSampleNotifications = [...new Set([...account.readSampleNotifications, ...sampleIds])]
    }
  })
}

export function saveAdDraft(user, fields) {
  const headline = fields.headline.trim()
  const copy = fields.copy.trim()
  if (!headline || !copy) throw new Error('Enter a headline and ad text.')
  const url = new URL(fields.destination.trim())
  if (!['http:', 'https:'].includes(url.protocol)) throw new Error('Use an HTTP or HTTPS destination.')

  updatePostData(user, (_, account) => {
    account.adDraft = { headline, copy, destination: url.href }
  })
}
