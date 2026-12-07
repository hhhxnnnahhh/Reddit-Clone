import { useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { usePosts } from '../features/posts/usePosts'
import { sendMessage } from '../services/demoFeatures'
import { getProfiles } from '../services/profileDirectory'
import { postAccountId } from '../services/postStore'

function Conversation({ user, recipient, messages }) {
  const authorId = postAccountId(user)
  const [text, setText] = useState('')
  const [error, setError] = useState('')
  const logRef = useRef(null)
  const latestMessageId = messages.at(-1)?.id

  useEffect(() => {
    const log = logRef.current
    if (log) log.scrollTop = log.scrollHeight
  }, [latestMessageId])

  function submit(event) {
    event.preventDefault()
    setError('')
    try {
      sendMessage(user, recipient.id, text)
      setText('')
    } catch (err) {
      setError(err.message)
    }
  }

  return (
    <div className="space-y-4">
      <div ref={logRef} className="max-h-96 space-y-2 overflow-y-auto" role="log" aria-label="Messages">
        {!messages.length && <p className="text-sm text-muted">Start a conversation with u/{recipient.username}.</p>}
        {messages.map((message) => (
          <div key={message.id} className={`max-w-[90%] rounded-xl border border-border px-3 py-2 ${message.authorId === authorId ? 'ml-auto bg-surface-hover' : 'mr-auto bg-surface'}`}>
            <p className="whitespace-pre-wrap wrap-break-word text-sm">{message.text}</p>
            <p className="mt-1 text-xs text-muted">
              {message.authorId === authorId ? 'You' : `u/${recipient.username}`} · {new Date(message.createdAt).toLocaleString()}
            </p>
          </div>
        ))}
      </div>
      <form className="space-y-2" onSubmit={submit}>
        <label className="block text-sm font-semibold">
          Message
          <textarea className="mt-1 block w-full rounded-lg border border-border bg-page px-3 py-2" rows={3}
            value={text} onChange={(event) => setText(event.target.value)} required maxLength={1000} />
        </label>
        {error && <p role="alert" className="text-sm text-muted">{error}</p>}
        <button type="submit" className="rounded-lg bg-text px-3 py-2 text-sm font-semibold text-page">Send message</button>
      </form>
    </div>
  )
}

export default function ChatPage() {
  const { user, messages } = usePosts()
  const [params, setParams] = useSearchParams()
  const accountId = postAccountId(user)
  const recipients = getProfiles().filter(({ id }) => id.startsWith('me-') && id !== accountId)
  const recipientsById = new Map(recipients.map((recipient) => [recipient.id, recipient]))
  const threads = new Map()

  for (const message of messages) {
    const otherId = message.authorId === accountId
      ? message.recipientId
      : message.recipientId === accountId ? message.authorId : null
    if (!recipientsById.has(otherId)) continue
    const thread = threads.get(otherId) ?? []
    thread.push(message)
    threads.set(otherId, thread)
  }

  const recent = [...threads].sort(([, first], [, second]) =>
    second.at(-1).createdAt.localeCompare(first.at(-1).createdAt),
  )
  const selectedUsername = params.get('with')
  const recipient = selectedUsername === null
    ? recipientsById.get(recent[0]?.[0])
    : recipients.find(({ username }) => username === selectedUsername)

  return (
    <section className="space-y-4">
      <h1 className="text-2xl font-bold">Chat</h1>
      <p className="text-sm text-muted">Messages are shared between demo accounts in this browser.</p>
      {recent.length > 0 && (
        <section aria-label="Recent conversations" className="space-y-2">
          <h2 className="text-sm font-semibold">Recent conversations</h2>
          <ul className="space-y-1">
            {recent.map(([id, thread]) => {
              const profile = recipientsById.get(id)
              return (
                <li key={id}>
                  <button type="button" aria-pressed={id === recipient?.id}
                    className="block w-full rounded-lg border border-border px-3 py-2 text-left hover:bg-surface-hover aria-pressed:bg-surface-hover"
                    onClick={() => setParams({ with: profile.username })}>
                    <span className="block text-sm font-semibold">u/{profile.username}</span>
                    <span className="block truncate text-xs text-muted">{thread.at(-1).text}</span>
                  </button>
                </li>
              )
            })}
          </ul>
        </section>
      )}
      {recipients.length > 0 ? (
        <label className="block text-sm font-semibold">
          Chat with
          <select className="mt-1 block w-full rounded-lg border border-border bg-surface px-3 py-2"
            value={recipient?.username ?? ''} onChange={(event) => setParams({ with: event.target.value })}>
            <option value="">Choose an account</option>
            {recipients.map(({ id, username }) => <option key={id} value={username}>u/{username}</option>)}
          </select>
        </label>
      ) : <p className="rounded-xl border border-border p-4 text-sm text-muted">Create a second demo account in this browser to try chat.</p>}
      {recipient && <Conversation key={recipient.id} user={user} recipient={recipient} messages={threads.get(recipient.id) ?? []} />}
    </section>
  )
}
