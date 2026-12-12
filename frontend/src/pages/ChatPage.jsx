import { useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useAuth } from '../features/auth/AuthContext'
import { usePostApi } from '../features/posts/usePostApi'
import { postApiError } from '../services/postApi'
import api from '../shared/api'

const refreshMs = 4000

function Conversation({ user, recipient, onSent }) {
  const endpoint = '/chat/' + recipient.id
  const thread = usePostApi(endpoint, refreshMs)
  const [text, setText] = useState('')
  const [older, setOlder] = useState([])
  const [olderCursor, setOlderCursor] = useState(undefined)
  const [sent, setSent] = useState([])
  const [error, setError] = useState('')
  const [sending, setSending] = useState(false)
  const [loadingOlder, setLoadingOlder] = useState(false)
  const retry = useRef(null)
  const logRef = useRef(null)
  const nextBefore = olderCursor === undefined ? thread.data?.nextBefore : olderCursor
  const messages = [...new Map([...older, ...(thread.data?.messages ?? []), ...sent]
    .map((message) => [message.id, message])).values()].sort((a, b) => a.id.localeCompare(b.id))
  const latestMessageId = messages.at(-1)?.id

  useEffect(() => {
    const log = logRef.current
    if (log) log.scrollTop = log.scrollHeight
  }, [latestMessageId])

  async function loadOlder() {
    setLoadingOlder(true)
    setError('')
    try {
      const { data } = await api.get(endpoint, { params: { before: nextBefore } })
      setOlder((current) => [...data.messages, ...current])
      setOlderCursor(data.nextBefore)
    } catch (err) {
      setError(postApiError(err))
    } finally {
      setLoadingOlder(false)
    }
  }

  async function submit(event) {
    event.preventDefault()
    const value = text.trim()
    if (!value || sending) return
    setError('')
    setSending(true)
    try {
      if (retry.current?.text !== value) retry.current = { text: value, clientId: crypto.randomUUID() }
      const { data } = await api.post(endpoint, retry.current)
      setSent((current) => [...current, data.message])
      setText('')
      retry.current = null
      thread.refresh()
      onSent()
    } catch (err) {
      setError(postApiError(err))
    } finally {
      setSending(false)
    }
  }

  return (
    <div className="space-y-4">
      {nextBefore && <button type="button" disabled={loadingOlder} onClick={loadOlder} className="text-sm text-link hover:underline">Load older messages</button>}
      <div ref={logRef} className="max-h-96 space-y-2 overflow-y-auto" role="log" aria-label="Messages">
        {thread.loading && <p role="status">Loading messages...</p>}
        {!messages.length && !thread.loading && !thread.error && <p className="text-sm text-muted">Start a conversation with u/{recipient.username}.</p>}
        {messages.map((message) => {
          const isOwn = message.authorId === user.id
          return (
            <div key={message.id} className={'max-w-[90%] rounded-xl border border-border px-3 py-2 ' + (isOwn ? 'ml-auto bg-surface-hover' : 'mr-auto bg-surface')}>
              <p className="whitespace-pre-wrap wrap-break-word text-sm">{message.text}</p>
              <p className="mt-1 text-xs text-muted">{isOwn ? 'You' : 'u/' + recipient.username} · {new Date(message.createdAt).toLocaleString()}</p>
            </div>
          )
        })}
      </div>
      <form className="space-y-2" onSubmit={submit}>
        <label className="block text-sm font-semibold">
          Message
          <textarea className="mt-1 block w-full rounded-lg border border-border bg-page px-3 py-2" rows={3}
            value={text} onChange={(event) => setText(event.target.value)} disabled={sending} required maxLength={1000} />
        </label>
        {(error || thread.error) && <p role="alert" className="text-sm text-muted">{error || thread.error}</p>}
        <button type="submit" disabled={sending || !text.trim()} className="rounded-lg bg-text px-3 py-2 text-sm font-semibold text-page disabled:opacity-50">Send message</button>
      </form>
    </div>
  )
}

export default function ChatPage() {
  const { user } = useAuth()
  const [params, setParams] = useSearchParams()
  const inbox = usePostApi(user ? '/chat' : null, refreshMs)
  const { recipients = [], recent = [] } = inbox.data ?? {}
  const selected = params.get('with')
  const recipient = selected === null
    ? recent[0]?.recipient
    : recipients.find(({ username }) => username.toLowerCase() === selected.toLowerCase())

  function choose(username) {
    setParams({ with: username })
  }

  return (
    <section className="space-y-4">
      <h1 className="text-2xl font-bold">Chat</h1>
      {inbox.loading && <p role="status">Loading conversations...</p>}
      {inbox.error && <p role="alert">{inbox.error} <button type="button" className="text-link" onClick={inbox.refresh}>Retry</button></p>}
      {recent.length > 0 && (
        <section aria-label="Recent conversations" className="space-y-2">
          <h2 className="text-sm font-semibold">Recent conversations</h2>
          <ul className="space-y-1">
            {recent.map(({ recipient: profile, lastMessage }) => <li key={profile.id}>
              <button type="button" aria-pressed={profile.id === recipient?.id}
                className="block w-full rounded-lg border border-border px-3 py-2 text-left hover:bg-surface-hover aria-pressed:bg-surface-hover"
                onClick={() => choose(profile.username)}>
                <span className="block text-sm font-semibold">u/{profile.username}</span>
                <span className="block truncate text-xs text-muted">{lastMessage.text}</span>
              </button>
            </li>)}
          </ul>
        </section>
      )}
      {recipients.length > 0 && <label className="block text-sm font-semibold">
        Chat with
        <select className="mt-1 block w-full rounded-lg border border-border bg-surface px-3 py-2"
          value={recipient?.username ?? ''} onChange={(event) => choose(event.target.value)}>
          <option value="">Choose an account</option>
          {recipients.map(({ id, username }) => <option key={id} value={username}>u/{username}</option>)}
        </select>
      </label>}
      {inbox.data && !recipients.length && <p className="rounded-xl border border-border p-4 text-sm text-muted">No other registered accounts are available yet.</p>}
      {selected && inbox.data && !recipient && <p role="alert">Chat recipient not found.</p>}
      {user && recipient && <Conversation key={user.id + ':' + recipient.id} user={user} recipient={recipient} onSent={inbox.refresh} />}
    </section>
  )
}
