import { useEffect, useState } from 'react'
import api from '../../shared/api'
import { useAuth } from '../auth/AuthContext'

const changeEvent = 'community-api-updated'

export function refreshCommunities() {
  window.dispatchEvent(new Event(changeEvent))
}

export function useCommunityRequest(path, userId) {
  const [result, setResult] = useState(null)
  const [revision, setRevision] = useState(0)

  useEffect(() => {
    const refresh = () => setRevision((value) => value + 1)
    window.addEventListener(changeEvent, refresh)
    return () => window.removeEventListener(changeEvent, refresh)
  }, [])

  useEffect(() => {
    if (!path) return
    const controller = new AbortController()
    api.get(path, { signal: controller.signal })
      .then(({ data }) => {
        if (!controller.signal.aborted) setResult({ path, userId, data })
      })
      .catch((error) => {
        if (controller.signal.aborted) return
        setResult({
          path,
          userId,
          error: error.response?.data?.message || 'Could not load results.',
        })
      })
    return () => controller.abort()
  }, [path, userId, revision])

  const current = result?.path === path && result?.userId === userId ? result : null
  return { data: current?.data, error: current?.error, loading: Boolean(path) && !current }
}

export function useCommunities() {
  const { user } = useAuth()
  const { data, error, loading } = useCommunityRequest('/communities', user?.id)
  return { communities: data ?? [], user, error, loading }
}
