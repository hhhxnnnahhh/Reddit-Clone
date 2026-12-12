
import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import {
  editPost,
  publishPost,
} from '../../services/postStore'
import {
  getDrafts,
  createDraft,
  updateDraft,
  deleteDraft,
} from '../../services/draftsApi'
import { usePosts } from './usePosts'
import { usePostApi } from './usePostApi'
import { editLivePost, livePost, livePostsEnabled, postApiError, publishLivePost } from '../../services/postApi'
import { useCommunityApi, useCommunityRequest } from '../communities/useCommunities'
const inputClass = 'w-full rounded-lg border border-border bg-page px-3 py-2 text-text focus:outline-2 focus:outline-link'
const secondaryClass = 'inline-flex min-h-10 items-center rounded-lg border border-border px-4 text-sm font-semibold hover:bg-surface-hover'

function PostEditor({ post, draft, user, communities, selectedCommunity }) {
  const initialFields = post || draft

  const [fields, setFields] = useState({
    community: initialFields?.community
      ? (initialFields.community.startsWith('r/')
        ? initialFields.community
        : `r/${initialFields.community}`)
      : selectedCommunity || '',
    title: initialFields?.title || '',
    content: initialFields?.content || '',
  })

  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const navigate = useNavigate()

  const title = post ? 'Edit post' : draft ? 'Resume draft' : 'Create a post'
  const cancelUrl = post ? `/post/${post.id}` : draft ? '/drafts' : '/'

  function changeField(event) {
    setFields({ ...fields, [event.target.name]: event.target.value })
  }

  async function saveDraft() {
    setError('')
    setSaving(true)

    try {
      const draftData = {
        title: fields.title,
        content: fields.content,
        community: fields.community.replace(/^r\//, ''),
      }

      if (draft) {
        await updateDraft(draft.id, draftData)
      } else {
        await createDraft(draftData)
      }

      navigate('/drafts')
    } catch (err) {
      setError(err.message || 'Could not save the draft.')
    } finally {
      setSaving(false)
    }
  }

  async function submit(event) {
    event.preventDefault()
    setError('')
    setSaving(true)

    try {
      if (post) {
        if (post.fromApi) await editLivePost(post.id, fields)
        else editPost(user, post.id, fields)
        navigate(cancelUrl)
      } else {
        const selected = communities.find(({ name }) => fields.community === `r/${name}`)
        const published = livePostsEnabled
          ? await publishLivePost(fields)
          : publishPost(user, fields, selected)
        if (draft) {
          try {
            await deleteDraft(draft.id)
          } catch {
            setError(
              'Your post was published, but the saved draft could not be deleted. Please remove it from My Drafts.'
            )
            navigate(`/post/${published.id}`)
            return
          }
        }

        navigate(`/post/${published.id}`)
      }
    } catch (err) {
      setError(postApiError(err))
    } finally {
      setSaving(false)
    }
  }

  return (
    <section>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold tracking-tight">{title}</h1>

        {!post && (
          <Link to="/drafts" className={secondaryClass}>
            Drafts
          </Link>
        )}
      </div>

      <form
        onSubmit={submit}
        className="space-y-5 rounded-xl border border-border bg-surface p-4 sm:p-6"
      >
        <div>
          <label htmlFor="post-community" className="mb-2 block text-sm font-semibold">
            Community
          </label>

          {post ? (
            <input
              id="post-community"
              className={inputClass}
              value={fields.community}
              readOnly
            />
          ) : (
            <select
              id="post-community"
              name="community"
              className={inputClass}
              value={fields.community}
              onChange={changeField}
              required
            >
              <option value="">Choose a community</option>
              {communities.map(({ id, name }) => (
                <option key={id} value={`r/${name}`}>
                  r/{name}
                </option>
              ))}
            </select>
          )}
        </div>

        <div>
          <label htmlFor="post-title" className="mb-2 block text-sm font-semibold">
            Title
          </label>

          <input
            id="post-title"
            name="title"
            className={inputClass}
            value={fields.title}
            onChange={changeField}
            maxLength={300}
            required
          />

          <p className="mt-1 text-right text-xs text-muted">
            {fields.title.length}/300
          </p>
        </div>

        <div>
          <label htmlFor="post-content" className="mb-2 block text-sm font-semibold">
            Body <span className="font-normal text-muted">(optional)</span>
          </label>

          <textarea
            id="post-content"
            name="content"
            className={inputClass}
            value={fields.content}
            onChange={changeField}
            rows={7}
            maxLength={10000}
          />
        </div>

        {error && (
          <p role="alert" className="text-sm text-text">
            {error}
          </p>
        )}

        <div className="flex flex-wrap justify-end gap-2">
          <Link className={secondaryClass} to={cancelUrl}>
            Cancel
          </Link>

          {!post && (
            <button
              type="button"
              onClick={saveDraft}
              disabled={saving}
              className={secondaryClass}
            >
              {saving ? 'Saving...' : 'Save draft'}
            </button>
          )}

          <button
            type="submit"
            disabled={saving}
            className="min-h-10 rounded-lg bg-primary px-4 text-sm font-semibold text-page hover:bg-primary-hover dark:text-text"
          >
            {saving ? 'Saving...' : post ? 'Save changes' : 'Publish'}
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

  const { posts, communities: localCommunities, user } = usePosts()
  const localPost = posts.find(({ id }) => id === postId)
  const remotePost = usePostApi(livePostsEnabled && user && postId && !localPost ? `/posts/${postId}` : null)

  const { data, loading: communitiesLoading, error: communitiesError } = useCommunityRequest('/communities', user?.id)
  const communities = useCommunityApi ? data ?? [] : localCommunities
  const [draft, setDraft] = useState(null)
  const [draftLoading, setDraftLoading] = useState(Boolean(draftId))
  const [draftError, setDraftError] = useState('')

  useEffect(() => {
    if (!draftId) {
      setDraft(null)
      setDraftLoading(false)
      return
    }

    let active = true

    async function loadDraft() {
      try {
        setDraftLoading(true)
        setDraftError('')

        const drafts = await getDrafts()
        const selectedDraft = drafts.find((item) => item.id === draftId)

        if (!selectedDraft) {
          throw new Error('Draft not found.')
        }

        if (active) {
          setDraft(selectedDraft)
        }
      } catch (err) {
        if (active) {
          setDraftError(err.message || 'Could not load the draft.')
        }
      } finally {
        if (active) {
          setDraftLoading(false)
        }
      }
    }

    loadDraft()

    return () => {
      active = false
    }
  }, [draftId])

  const post = remotePost.data?.post ? livePost(remotePost.data.post) : localPost

  if (!user) {
    return (
      <Link to="/login" className={secondaryClass}>
        Log in to manage posts
      </Link>
    )
  }

  if (!postId && communitiesLoading) return <p>Loading communitiesâ€¦</p>
  if (!postId && communitiesError) return <p role="alert">{communitiesError}</p>
  if (draftLoading) return <p>Loading draft...</p>
  if (draftError) return <p role="alert">{draftError}</p>
  if (remotePost.loading) return <p role="status">Loading post editor…</p>
  if (remotePost.error) return <p role="alert">{remotePost.error}</p>
  if (postId && (!post || post.authorId !== (post.fromApi ? user.id : `me-${user.id}`))) {
    return <p role="alert">This post is unavailable for editing.</p>
  }

  if (!postId && draftId && !draft) {
    return <p role="alert">Draft not found.</p>
  }

  const community = communities.find(
    ({ name }) => name === params.get('community')
  )
  const selectedCommunity = community ? `r/${community.name}` : ''

  return (
    <PostEditor
      key={postId || draftId || selectedCommunity || 'new'}
      post={post}
      draft={draft}
      user={user}
      communities={communities}
      selectedCommunity={selectedCommunity}
    />
  )
}
