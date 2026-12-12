import api from '../shared/api'

async function requestData(request) {
  try {
    const response = await request
    return response.data
  } catch (error) {
    throw new Error(
      error.response?.data?.message ||
      error.message ||
      'Draft request failed.'
    )
  }
}

export function getDrafts() {
  return requestData(api.get('/drafts'))
}

export function createDraft(draftData) {
  return requestData(api.post('/drafts', draftData))
}

export function updateDraft(draftId, draftData) {
  return requestData(api.put(`/drafts/${draftId}`, draftData))
}

export function deleteDraft(draftId) {
  return requestData(api.delete(`/drafts/${draftId}`))
}
