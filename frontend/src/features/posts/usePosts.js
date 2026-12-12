import { useSearchParams } from 'react-router-dom'
import { useMemo, useSyncExternalStore } from 'react'
import { useAuth } from '../auth/AuthContext'
import {
  getPostAccount,
  getPostSnapshot,
  postChangeEvent,
  postStorageKey,
  readPostData,
} from '../../services/postStore'

function subscribe(onChange) {
  function onStorage(event) {
    if (event.key === postStorageKey || event.key === null) onChange()
  }
  window.addEventListener(postChangeEvent, onChange)
  window.addEventListener('storage', onStorage)
  return () => {
    window.removeEventListener(postChangeEvent, onChange)
    window.removeEventListener('storage', onStorage)
  }
}

export function usePosts() {
  const { user } = useAuth()

  const snapshot = useSyncExternalStore(subscribe, getPostSnapshot)
  const data = useMemo(() => readPostData(snapshot), [snapshot])

  const account = getPostAccount(data, user)

  const posts = useMemo(
    () =>
      data.posts.map((post) => ({
        ...post,
        userVote: account.votes[post.id] ?? 0,
      })),
    [data.posts, account.votes]
  )

  return {
    posts,
    communities: data.communities,
    messages: data.messages,
    comments: data.comments.map((comment) => ({
      ...comment,
      score: comment.score ?? 0,
      userVote: account.commentVotes[`${comment.postId}:${comment._id}`] ?? 0,
    })),
    account,
    user,
  }
}

export function usePostListQuery(defaultSort = 'new', enhanced = false) {
  const [params, setParams] = useSearchParams()
  const requestedSort = params.get('sort')
  const sort = (enhanced ? ['new', 'top', 'hot'] : ['new', 'top']).includes(requestedSort) ? requestedSort : defaultSort
  const requestedPage = Number(params.get('page'))
  const page = Number.isSafeInteger(requestedPage) ? Math.min(10000, Math.max(1, requestedPage)) : 1
  const requestedPeriod = params.get('period')
  const period = ['day', 'week', 'month', 'year'].includes(requestedPeriod) ? requestedPeriod : 'all'
  const flair = params.get('flair') || ''
  const compact = params.get('view') === 'compact'

  function changePage(nextPage, nextSort = sort) {
    const next = new URLSearchParams(params)
    if (nextSort === defaultSort) next.delete('sort')
    else next.set('sort', nextSort)
    next.delete('page')
    if (nextPage > 1) next.set('page', String(nextPage))
    setParams(next)
  }
  function setFilter(name, value) {
    const next = new URLSearchParams(params)
    if (value) next.set(name, value)
    else next.delete(name)
    if (name !== 'view') next.delete('page')
    setParams(next)
  }
  return { page, sort, changePage, period, flair, compact, setFilter }
}
