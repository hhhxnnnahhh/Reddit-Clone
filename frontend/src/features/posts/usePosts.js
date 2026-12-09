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

export function usePostListQuery(defaultSort = 'new') {
  const [params, setParams] = useSearchParams()
  const requestedSort = params.get('sort')
  const sort = ['new', 'top'].includes(requestedSort) ? requestedSort : defaultSort
  const requestedPage = Number(params.get('page'))
  const page = Number.isSafeInteger(requestedPage) ? Math.min(10000, Math.max(1, requestedPage)) : 1

  function changePage(nextPage, nextSort = sort) {
    const next = new URLSearchParams(params)
    if (nextSort === defaultSort) next.delete('sort')
    else next.set('sort', nextSort)
    next.delete('page')
    if (nextPage > 1) next.set('page', String(nextPage))
    setParams(next)
  }
  return { page, sort, changePage }
}
