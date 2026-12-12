import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { createDraft, deleteDraft, getDrafts, updateDraft } from '../../services/draftsApi'
import { editLivePost, postApiError, postFlairs, postImageUrl, publishLivePost } from '../../services/postApi'
import { useAuth } from '../auth/AuthContext'
import { usePostApi } from './usePostApi'
import api from '../../shared/api'

const inputClass = 'w-full rounded-lg border border-border bg-page px-3 py-2 text-text focus:outline-2 focus:outline-link'
const secondaryClass = 'inline-flex min-h-10 items-center rounded-lg border border-border px-4 text-sm font-semibold hover:bg-surface-hover'

function PostEditor({ post, draft, original, communities, selectedCommunity }) {
  const initial = post ?? draft
  const [fields, setFields] = useState({
    community: (initial?.community || selectedCommunity).replace(/^r\//, ''),
    title: initial?.title ?? original?.title ?? '',
    content: initial?.content ?? '',
    type: initial?.type ?? (original ? 'repost' : 'text'),
    flair: initial?.flair ?? '',
    linkUrl: initial?.linkUrl ?? '',
    imageAlt: initial?.imageAlt ?? '',
    imageData: initial?.imageData ?? '',
  })
  const [choices, setChoices] = useState(
  initial?.pollOptions?.length ? initial.pollOptions : ['', '']
  )
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const [readingImage, setReadingImage] = useState(false)
  const [communityDetails, setCommunityDetails] = useState(null)
  const [rulesLoading, setRulesLoading] = useState(false)
  const navigate = useNavigate()
  const cancelUrl = post ? '/post/' + post.id : draft ? '/drafts' : '/'

  useEffect(() => {
    const slug = fields.community?.trim()
    if (!slug) {
      setCommunityDetails(null)
      return
    }
    let active = true
    setRulesLoading(true)
    api.get(`/communities/${encodeURIComponent(slug)}`)
      .then(({ data }) => {
        if (active) setCommunityDetails(data)
      })
      .catch(() => {
        if (active) setCommunityDetails(null)
      })
      .finally(() => {
        if (active) setRulesLoading(false)
      })
    return () => { active = false }
  }, [fields.community])

  function change(event) {
    const { name, value } = event.target
    setFields((current) => ({ ...current, [name]: value }))
  }

  async function selectImage(event) {
    const file = event.target.files?.[0]
    setFields((current) => ({ ...current, imageData: '' }))
    if (!file) return
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type) || file.size > 2 * 1024 * 1024) {
      event.target.value = ''
      setError('Choose a JPG, PNG or WebP image up to 2 MB.')
      return
    }
    setError('')
    setReadingImage(true)
    try {
      const imageData = await new Promise((resolve, reject) => {
        const reader = new FileReader()
        reader.onload = () => resolve(reader.result)
        reader.onerror = () => reject(new Error('Could not read the image.'))
        reader.readAsDataURL(file)
      })
      setFields((current) => ({ ...current, imageData }))
    } catch (err) {
      setError(err.message)
    } finally {
      setReadingImage(false)
    }
  }

    async function saveDraft() {
    setError('')
    setSaving(true)

    try {
      const {
        title,
        content,
        community,
        flair,
        type,
        linkUrl,
        imageData,
        imageAlt,
      } = fields

      const draftData = {
        title,
        content,
        community,
        flair,
        type,
        linkUrl: type === 'link' ? linkUrl : '',
        imageData: type === 'image' ? imageData : '',
        imageAlt: type === 'image' ? imageAlt : '',
        pollOptions: type === 'poll' ? choices : [],
      }

      if (draft) {
        await updateDraft(draft.id, draftData)
      } else {
        await createDraft(draftData)
      }

      navigate('/drafts')
    } catch (err) {
      setError(postApiError(err))
    } finally {
      setSaving(false)
    }
  }

  async function submit(event) {
    event.preventDefault()
    setError('')
    setSaving(true)
    try {
      const { title, content, flair, type, linkUrl, imageData, imageAlt, community } = fields
      const payload = { title, content, flair }
      if (type === 'link') payload.linkUrl = linkUrl
      if (type === 'image') {
        payload.imageAlt = imageAlt
        if (imageData) payload.imageData = imageData
      }
      if (post) {
        await editLivePost(post.id, payload)
        navigate(cancelUrl)
        return
      }
      if (type === 'poll') payload.pollOptions = choices
      if (type === 'repost') payload.originalPostId = original.id
      const published = await publishLivePost({ ...payload, type, community })
      if (draft) {
        try {
          await deleteDraft(draft.id)
        } catch {
          navigate('/post/' + published.id, { state: { draftNotice: 'Post published. The draft is still in My Drafts.' } })
          return
        }
      }
      navigate('/post/' + published.id)
    } catch (err) {
      setError(postApiError(err))
    } finally {
      setSaving(false)
    }
  }

  return (
    <section>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
        <h1 className="text-2xl font-bold tracking-tight">{post ? 'Edit post' : draft ? 'Resume draft' : original ? 'Repost' : 'Create a post'}</h1>
        {!post && !original && <Link to="/drafts" className={secondaryClass}>Drafts</Link>}
      </div>
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_300px]">
        <form onSubmit={submit} className="space-y-5 rounded-xl border border-border bg-surface p-4 sm:p-6">
        <div className="space-y-2">
          <label htmlFor="post-community" className="block text-sm font-semibold">Community</label>
          {post ? <input id="post-community" className={inputClass} value={fields.community ? 'r/' + fields.community : ''} readOnly /> : (
            <select id="post-community" name="community" className={inputClass} value={fields.community} onChange={change} required>
              <option value="">Choose a community</option>
              {communities.map(({ id, name }) => <option key={id} value={name}>r/{name}</option>)}
            </select>
          )}
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="space-y-2 text-sm font-semibold">
            <span>Post type</span>
            <select name="type" value={fields.type} className={inputClass} onChange={change} disabled={Boolean(post || original)}>
              <option value="text">Text</option>
              <option value="link">Link</option>
              <option value="image">Image</option>
              <option value="poll">Poll</option>
              {fields.type === 'repost' && <option value="repost">Repost</option>}
            </select>
          </label>
          <label className="space-y-2 text-sm font-semibold">
            <span>Post flair</span>
            <select name="flair" value={fields.flair} className={inputClass} onChange={change}>
              <option value="">No flair</option>
              {postFlairs.map((tag) => <option key={tag}>{tag}</option>)}
            </select>
          </label>
        </div>
        <div className="space-y-2">
          <label htmlFor="post-title" className="block text-sm font-semibold">Title</label>
          <input id="post-title" name="title" className={inputClass} value={fields.title} onChange={change} maxLength={300} required />
          <span className="block text-right text-xs font-normal text-muted">{fields.title.length}/300</span>
        </div>
        <label className="block space-y-2 text-sm font-semibold">
          <span>Body <span className="font-normal text-muted">(optional)</span></span>
          <textarea name="content" className={inputClass} value={fields.content} onChange={change} rows={7} maxLength={10000} />
        </label>
        {fields.type === 'link' && <label className="block space-y-2 text-sm font-semibold">
          <span>Link URL</span>
          <input name="linkUrl" type="url" value={fields.linkUrl} onChange={change} className={inputClass} maxLength={2048} required />
        </label>}
        {fields.type === 'image' && <div className="space-y-3">
          <label className="block space-y-2 text-sm font-semibold">
            <span>{post ? 'Replace image' : 'Image'}</span>
            <input type="file" accept="image/png,image/jpeg,image/webp" onChange={selectImage} disabled={readingImage} className={inputClass} required={!post && !fields.imageData} />
          </label>
          {(fields.imageData || post) && <img className="max-h-52 rounded-lg object-contain" src={fields.imageData || postImageUrl(post.id)} alt={fields.imageAlt || 'Image preview'} />}
          <label className="block space-y-2 text-sm font-semibold">
            <span>Image description (optional)</span>
            <input name="imageAlt" value={fields.imageAlt} onChange={change} className={inputClass} maxLength={250} />
          </label>
        </div>}
        {fields.type === 'poll' && !post && <fieldset className="space-y-2">
          <legend className="text-sm font-semibold">Poll choices</legend>
          {choices.map((choice, index) => <input key={index} aria-label={'Option ' + (index + 1)} value={choice} maxLength={80} required className={inputClass}
            onChange={(event) => {
              const { value } = event.target
              setChoices((current) => current.map((item, position) => index === position ? value : item))
            }} />)}
          <div className="flex flex-wrap gap-2">
            {choices.length < 6 && <button type="button" className={secondaryClass} onClick={() => setChoices([...choices, ''])}>Add choice</button>}
            {choices.length > 2 && <button type="button" className={secondaryClass} onClick={() => setChoices(choices.slice(0, -1))}>Remove last choice</button>}
          </div>
        </fieldset>}
        {original && <Link className="block text-sm text-link hover:underline" to={'/post/' + original.id}>Original post · {original.title}</Link>}
        {error && <p role="alert" className="text-sm text-text">{error}</p>}
        <div className="flex flex-wrap justify-end gap-2">
          <Link className={secondaryClass} to={cancelUrl}>Cancel</Link>
          {!post && fields.type !== 'repost' && (
            <button
            type="button"
            onClick={saveDraft}
            disabled={saving || readingImage}
            className={secondaryClass}
          >
            Save draft
          </button>
        )}
          <button type="submit" disabled={saving || readingImage} className="min-h-10 rounded-lg bg-primary px-4 text-sm font-semibold text-page hover:bg-primary-hover dark:text-text">
            {saving ? 'Saving...' : post ? 'Save changes' : 'Publish'}
          </button>
        </div>
      </form>

        <aside className="h-fit rounded-xl border border-border bg-surface p-4 space-y-3" aria-label="Community Rules">
          <h2 className="text-sm font-bold">
            {fields.community ? `r/${fields.community} Rules` : 'Community Rules'}
          </h2>
          {!fields.community ? (
            <p className="text-xs text-muted">Select a community to view its posting rules.</p>
          ) : rulesLoading ? (
            <p className="text-xs text-muted">Loading rules...</p>
          ) : communityDetails?.rules?.length ? (
            <ol className="space-y-2.5 text-xs">
              {communityDetails.rules.map((rule, index) => (
                <li key={index} className="rounded-lg border border-border bg-page p-2.5">
                  <p className="font-semibold text-text">{index + 1}. {rule.title}</p>
                  {rule.description && <p className="mt-1 text-muted">{rule.description}</p>}
                </li>
              ))}
            </ol>
          ) : (
            <p className="text-xs text-muted">No specific rules set for r/{fields.community} yet. Please follow standard community guidelines.</p>
          )}
          {communityDetails?.requirePostApproval !== false && fields.community && (
            <p className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-2 text-[11px] font-medium text-amber-700 dark:text-amber-400">
              Note: Posts in r/{fields.community} require moderator approval before appearing in the public feed.
            </p>
          )}
        </aside>
      </div>
    </section>
  )
}

export default function PostEditorPage() {
  const { postId } = useParams()
  const [params] = useSearchParams()
  const draftId = !postId ? params.get('draft') : null
  const originalId = !postId && !draftId ? params.get('repost') : null
  const { user } = useAuth()
  const postRequest = usePostApi(user && postId ? '/posts/' + encodeURIComponent(postId) : null)
  const communityRequest = usePostApi(user && !postId ? '/posts/communities' : null)
  const originalRequest = usePostApi(user && originalId ? '/posts/' + encodeURIComponent(originalId) : null)
  const [draftResult, setDraftResult] = useState(null)
  const userId = user?.id
  useEffect(() => {
    if (!userId || !draftId) return
    let active = true
    getDrafts().then((drafts) => {
      if (active) setDraftResult({ id: draftId, userId, draft: drafts.find((item) => item.id === draftId) })
    }).catch((err) => {
      if (active) setDraftResult({ id: draftId, userId, error: postApiError(err) })
    })
    return () => { active = false }
  }, [draftId, userId])
  const draftRequest = draftResult?.id === draftId && draftResult?.userId === userId ? draftResult : null
  const post = postRequest.data?.post
  const original = originalRequest.data?.post
  const draft = draftRequest?.draft
  const communities = communityRequest.data?.communities ?? []
  const selectedCommunity = communities.find(({ name }) => name === params.get('community'))?.name ?? ''
  const error = postRequest.error || communityRequest.error || originalRequest.error || draftRequest?.error

  if (!user) return <Link to="/login" className={secondaryClass}>Log in to manage posts</Link>
  if (error) return <p role="alert">{error}</p>
  if (postRequest.loading || communityRequest.loading || originalRequest.loading || (draftId && !draftRequest)) return <p role="status">Loading post editor…</p>
  if (postId && post?.authorId !== user.id) return <p role="alert">This post is unavailable for editing.</p>
  if (draftId && !draft) return <p role="alert">Draft not found.</p>
  if (originalId && (!original || original.type === 'repost')) return <p role="alert">Choose an original post to repost.</p>
  if (!postId && !communities.length) {
    return (
      <div className="space-y-3 rounded-xl border border-border bg-surface p-4">
        <p>There are no communities to post in yet.</p>
        <Link to="/communities/create" className={secondaryClass}>Create a community</Link>
      </div>
    )
  }

  return <PostEditor key={postId || draftId || originalId || selectedCommunity || 'new'} post={post} draft={draft} original={original} communities={communities} selectedCommunity={selectedCommunity} />
}
