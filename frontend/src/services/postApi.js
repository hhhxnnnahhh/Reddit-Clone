import api from '../shared/api'

export const livePostsEnabled = import.meta.env.VITE_USE_MOCKS === 'false'

export function livePost(post) {
  return { ...post, fromApi: true }
}

export function postApiError(error) {
  const data = error.response?.data
  return Object.values(data?.errors ?? {})[0] || data?.message || error.message || 'Could not complete the request.'
}

export async function publishLivePost(fields) {
  const { data } = await api.post('/posts', fields)
  return data.post
}

export function editLivePost(id, { title, content }) {
  return api.patch(`/posts/${id}`, { title, content })
}

export function deleteLivePost(id) {
  return api.delete(`/posts/${id}`)
}

export function setLivePreference(id, kind, enabled) {
  const endpoint = `/posts/${id}/preferences/${kind}`
  return enabled ? api.put(endpoint) : api.delete(endpoint)
}

export async function voteOnLivePost(id, value) {
  const { data } = await api.post(`/posts/${id}/vote`, { value })
  return { score: data.upvotes - data.downvotes, userVote: data.userVote }
}

export function removeCommunityPost(communityName, postId, reason = '') {
  return api.patch(`/communities/${encodeURIComponent(communityName)}/posts/${encodeURIComponent(postId)}/remove`, { reason })
}

export function restoreCommunityPost(communityName, postId) {
  return api.patch(`/communities/${encodeURIComponent(communityName)}/posts/${encodeURIComponent(postId)}/restore`)
}
