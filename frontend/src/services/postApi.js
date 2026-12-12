import api from '../shared/api'

export const livePostsEnabled = import.meta.env.VITE_USE_MOCKS === 'false'
export const postFlairs = ['Discussion', 'Question', 'Showcase', 'Help', 'News']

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

export function editLivePost(id, fields) {
  return api.patch(`/posts/${id}`, fields)
}

export function postImageUrl(id) {
  return `${api.defaults.baseURL.replace(/\/$/, '')}/posts/${encodeURIComponent(id)}/image`
}

export function voteInPoll(id, option) {
  return api.post(`/posts/${id}/poll`, { option })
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
