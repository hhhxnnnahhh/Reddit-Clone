import { useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import {
  editPost,
  postAccountId,
  publishPost,
  savePostDraft,
} from '../../services/postStore'
import { usePosts } from './usePosts'

const inputClass = 'w-full rounded-lg border border-border bg-page px-3 py-2 text-text focus:outline-2 focus:outline-link'
const secondaryClass = 'inline-flex min-h-10 items-center rounded-lg border border-border px-4 text-sm font-semibold hover:bg-surface-hover'

function PostEditor({ post, draft, user, communities, selectedCommunity }) {
  const initialFields = post || draft
  const [fields, setFields] = useState({
    community: initialFields?.community ?? selectedCommunity,
    title: initialFields?.title ?? '',
    content: initialFields?.content ?? '',
  })
  const [error, setError] = useState('')
  const navigate = useNavigate()
  const title = post ? 'Edit post' : draft ? 'Resume draft' : 'Create a post'
  const cancelUrl = post ? `/post/${post.id}` : draft ? '/drafts' : '/'

  function changeField(event) {
    setFields({ ...fields, [event.target.name]: event.target.value })
  }

  function submit(event) {
    event.preventDefault()
    setError('')
    try {
      if (post) {
        editPost(user, post.id, fields)
        navigate(cancelUrl)
      } else {
        const published = publishPost(user, fields, draft?.id)
        navigate(`/post/${published.id}`)
      }
    } catch (err) {
      setError(err.message)
    }
  }

  function saveDraft() {
    setError('')
    try {
      savePostDraft(user, fields, draft?.id)
      navigate('/drafts')
    } catch (err) {
      setError(err.message)
    }
  }

  return (
    <section>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
        {!post && <Link to="/drafts" className={secondaryClass}>Drafts</Link>}
      </div>
      <form onSubmit={submit} className="space-y-5 rounded-xl border border-border bg-surface p-4 sm:p-6">
        <div>
          <label htmlFor="post-community" className="mb-2 block text-sm font-semibold">Community</label>
          {post ? (
            <input id="post-community" className={inputClass} value={fields.community} readOnly />
          ) : (
            <select id="post-community" name="community" className={inputClass} value={fields.community} onChange={changeField} required>
              <option value="">Choose a community</option>
              {communities.map(({ id, name }) => <option key={id}>r/{name}</option>)}
            </select>
          )}
        </div>
        <div>
          <label htmlFor="post-title" className="mb-2 block text-sm font-semibold">Title</label>
          <input id="post-title" name="title" className={inputClass} value={fields.title} onChange={changeField} maxLength={300} required />
          <p className="mt-1 text-right text-xs text-muted">{fields.title.length}/300</p>
        </div>
        <div>
          <label htmlFor="post-content" className="mb-2 block text-sm font-semibold">Body <span className="font-normal text-muted">(optional)</span></label>
          <textarea id="post-content" name="content" className={inputClass} value={fields.content} onChange={changeField} rows={7} />
        </div>
        {error && <p role="alert" className="text-sm text-text">{error}</p>}
        <div className="flex flex-wrap justify-end gap-2">
          <Link className={secondaryClass} to={cancelUrl}>Cancel</Link>
          {!post && <button type="button" onClick={saveDraft} className={secondaryClass}>Save draft</button>}
          <button type="submit" className="min-h-10 rounded-lg bg-primary px-4 text-sm font-semibold text-page hover:bg-primary-hover dark:text-text">
            {post ? 'Save changes' : 'Publish'}
          </button>
        </div>
      </form>
    </section>
  )
}

export default function PostEditorPage() {
  const { postId } = useParams()
  const [params] = useSearchParams()
  const draftId = params.get('draft')
  const { posts, communities, account, user } = usePosts()
  const post = posts.find(({ id }) => id === postId)
  const draft = account.drafts.find(({ id }) => id === draftId)

  if (!user) return <Link to="/login" className={secondaryClass}>Log in to manage posts</Link>

  if (postId && (!post || post.authorId !== postAccountId(user))) {
    return <p role="alert">This post is unavailable for editing.</p>
  }
  if (!postId && draftId && !draft) return <p role="alert">Draft not found.</p>

  const community = communities.find(({ name }) => name === params.get('community'))
  const selectedCommunity = community ? `r/${community.name}` : ''
  return <PostEditor key={postId || draftId || selectedCommunity || 'new'} post={post} draft={draft} user={user} communities={communities} selectedCommunity={selectedCommunity} />
}
