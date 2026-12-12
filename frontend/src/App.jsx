
import { Link, Navigate, Routes, Route, useParams } from 'react-router-dom'
import Layout from './shared/Layout'
import RequireAuth from './features/auth/RequireAuth'
import { useAuth } from './features/auth/AuthContext'
import { postAccountId } from './services/postStore'

// Pair 1, Member A: auth and settings
import LoginPage from './features/auth/LoginPage'
import RegisterPage from './features/auth/RegisterPage'
import InterestsPage from './features/auth/InterestsPage'
import SettingsPage from './features/settings/SettingsPage'
import EditProfilePage from './features/settings/EditProfilePage'
import EditAvatarPage from './features/settings/EditAvatarPage'
import DisplayModePage from './features/settings/DisplayModePage'

// Pair 1, Member B: profile, drafts and search
import ProfilePage from './pages/profile/ProfilePage'
import DraftsPage from './pages/drafts/DraftsPage'
import SearchResultsPage from './pages/search/SearchResultsPage'
import SearchUsersPage from './pages/search/SearchUsersPage'
import SearchCommunitiesPage from './pages/search/SearchCommunitiesPage'

// Pair 3: posts
import PostDetailPage from './pages/PostDetailPage'
import PostHistory from './features/posts/PostHistory'
import PostFeedPage from './features/posts/PostFeedPage'
import PostEditorPage from './features/posts/PostEditorPage'

// Community pages
import Explore from './pages/Explore'
import Community from './pages/community'
import ModDashboardPage from './pages/ModDashboardPage'
import CreateCommunityPopup from './components/create-community'

// Other pages
import GamesPage from './pages/GamesPage'
import ManageCommunitiesPage from './pages/ManageCommuntesPage'
import ResourcePage from './pages/ResourcePage'
import NotificationsPage from './pages/NotificationsPage'
import AdvertisePage from './pages/AdvertisePage'
import AdDraftPage from './pages/AdDraftPage'
import ChatPage from './pages/ChatPage'
import CustomFeedsPage from './pages/CustomFeedsPage'

function NotFound() {
  return (
    <div className="rounded border border-border bg-surface p-4">
      <h1 className="font-semibold">Page not found</h1>
      <Link className="mt-2 inline-block text-link hover:underline" to="/">
        Back to Home
      </Link>
    </div>
  )
}

// PostDetailPage needs the post id and the current user as props
function PostDetailRoute() {
  const { postId } = useParams()
  const { user } = useAuth()
  const currentUser = user
    ? { _id: postAccountId(user), username: user.username }
    : null

  return (
    <PostDetailPage
      key={`${postId}:${currentUser?._id}`}
      postId={postId}
      currentUser={currentUser}
    />
  )
}

function ProfileAlias() {
  const { username } = useParams()
  return <Navigate to={`/user/${encodeURIComponent(username)}`} replace />
}

function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />

      <Route element={<RequireAuth />}>
        <Route path="/onboarding/interests" element={<InterestsPage />} />
        <Route path="/avatar" element={<EditAvatarPage />} />
      </Route>

      <Route element={<Layout />}>
        <Route path="/" element={<PostFeedPage />} />
        <Route path="/popular" element={<PostFeedPage list="popular" />} />
        <Route path="/news" element={<PostFeedPage list="news" />} />
        <Route path="/games" element={<GamesPage />} />
        <Route path="/resources/:slug" element={<ResourcePage />} />
        <Route path="/advertise" element={<AdvertisePage />} />

        <Route path="/post/:postId" element={<PostDetailRoute />} />

        <Route path="/communities" element={<Explore />} />
        <Route path="/communities/manage" element={<ManageCommunitiesPage />} />
        <Route path="/explore" element={<Navigate to="/communities" replace />} />
        <Route path="/community/:name" element={<Community />} />
        <Route path="/r/:name" element={<Community />} />

        <Route path="/user/:username" element={<ProfilePage />} />
        <Route path="/profile/:username" element={<ProfileAlias />} />

        <Route path="/search" element={<SearchResultsPage />} />
        <Route path="/search/users" element={<SearchUsersPage />} />
        <Route path="/search/communities" element={<SearchCommunitiesPage />} />

        <Route element={<RequireAuth />}>
          <Route path="/settings" element={<SettingsPage />} />
          <Route path="/advertise/draft" element={<AdDraftPage />} />
          <Route path="/chat" element={<ChatPage />} />
          <Route path="/feeds" element={<CustomFeedsPage />} />
          <Route path="/communities/create" element={<CreateCommunityPopup />} />
          <Route path="/community/:name/mod" element={<ModDashboardPage />} />
          <Route path="/r/:communityName/mod" element={<ModDashboardPage />} />
          <Route path="/create-community" element={<Navigate to="/communities/create" replace />} />
          <Route path="/settings/profile" element={<EditProfilePage />} />
          <Route path="/settings/display" element={<DisplayModePage />} />
          <Route path="/notifications" element={<NotificationsPage />} />
          <Route path="/drafts" element={<DraftsPage />} />

          {/* Post creation and editing */}
          <Route path="/submit" element={<PostEditorPage />} />
          <Route path="/post/:postId/edit" element={<PostEditorPage />} />

          {/* Saved and hidden posts */}
          <Route path="/history" element={<><h1 className="mb-4 text-2xl font-bold">History</h1><PostHistory /></>} />
          <Route path="/saved" element={<PostFeedPage list="saved" />} />
          <Route path="/hidden" element={<PostFeedPage list="hidden" />} />
        </Route>

        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  )
}

export default App
