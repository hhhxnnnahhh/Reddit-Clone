import { useEffect, useState } from 'react'
import api from '../../shared/api'
import { postApiError } from '../../services/postApi'
import { useAuth } from '../auth/AuthContext'

export function usePostApi(endpoint) {
  const { user } = useAuth()
  const userId = user?.id
  const [revision, setRevision] = useState(0)
  const [result, setResult] = useState(null)

  useEffect(() => {
    if (!endpoint) return
    const controller = new AbortController()
    api.get(endpoint, { signal: controller.signal }).then(({ data }) => {
      if (!controller.signal.aborted) setResult({ endpoint, userId, data })
    }).catch((error) => {
      if (!controller.signal.aborted) setResult({ endpoint, userId, error: postApiError(error) })
    })
    return () => controller.abort()
  }, [endpoint, userId, revision])

  const current = endpoint && result?.endpoint === endpoint && result.userId === userId ? result : null
  return {
    data: current?.data,
    error: current?.error,
    loading: Boolean(endpoint && !current),
    refresh: () => setRevision((value) => value + 1),
  }
}
