import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { usePosts } from '../features/posts/usePosts'
import { sendMessage } from '../services/demoFeatures'
import { getProfiles } from '../services/profileDirectory'
import { postAccountId } from '../services/postStore'

function Conversation({ user, recipient, messages }) {
  const authorId = postAccountId(user)
  const [text, setText] = useState('')
  const [error, setError] = useState('')
  const thread = messages.filter((item) =>
    (item.authorId === authorId && item.recipientId === recipient.id) ||
    (item.authorId === recipient.id && item.recipientId === authorId),
  )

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
      <div className="max-h-96 space-y-2 overflow-y-auto" role="log" aria-label="Messages">
        {!thread.length && <p className="text-sm text-muted">Start a conversation with u/{recipient.username}.</p>}
        {thread.map((message) => (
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
  const recipients = getProfiles().filter(({ id }) => id.startsWith('me-') && id !== postAccountId(user))
  const recipient = recipients.find(({ username }) => username === params.get('with'))

  return (
    <section className="space-y-4">
      <h1 className="text-2xl font-bold">Chat</h1>
      <p className="text-sm text-muted">Messages are shared between demo accounts in this browser.</p>
      {recipients.length > 0 ? (
        <label className="block text-sm font-semibold">
          Chat with
          <select className="mt-1 block w-full rounded-lg border border-border bg-surface px-3 py-2"
            value={recipient?.username ?? ''} onChange={(event) => setParams(event.target.value ? { with: event.target.value } : {})}>
            <option value="">Choose an account</option>
            {recipients.map(({ id, username }) => <option key={id} value={username}>u/{username}</option>)}
          </select>
        </label>
      ) : <p className="rounded-xl border border-border p-4 text-sm text-muted">Create a second demo account in this browser to try chat.</p>}
      {recipient && <Conversation key={recipient.id} user={user} recipient={recipient} messages={messages} />}
    </section>
  )
}
