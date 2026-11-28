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
  return {
    posts: data.posts,
    communities: data.communities,
    comments: data.comments,
    messages: data.messages,
    account: getPostAccount(data, user),
    user,
  }
}
