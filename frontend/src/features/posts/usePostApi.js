import { useEffect, useState } from 'react'
import api from '../../shared/api'
import { postApiError } from '../../services/postApi'
import { useAuth } from '../auth/AuthContext'

export function usePostApi(endpoint, refreshInterval = 0) {
  const { user } = useAuth()
  const userId = user?.id
  const [revision, setRevision] = useState(0)
  const [result, setResult] = useState(null)

  useEffect(() => {
    if (!endpoint) return
    const controller = new AbortController()
    let pending = false
    async function load() {
      if (pending || controller.signal.aborted) return
      pending = true
      try {
        const { data } = await api.get(endpoint, { signal: controller.signal })
        if (!controller.signal.aborted) setResult({ endpoint, userId, data })
      } catch (error) {
        if (!controller.signal.aborted) setResult({ endpoint, userId, error: postApiError(error) })
      } finally {
        pending = false
      }
    }
    load()
    const timer = refreshInterval ? window.setInterval(() => {
      if (!document.hidden) load()
    }, refreshInterval) : null
    return () => {
      controller.abort()
      if (timer !== null) window.clearInterval(timer)
    }
  }, [endpoint, userId, revision, refreshInterval])

  const current = endpoint && result?.endpoint === endpoint && result.userId === userId ? result : null
  return {
    data: current?.data,
    error: current?.error,
    loading: Boolean(endpoint && !current),
    refresh: () => setRevision((value) => value + 1),
  }
}
