import { Routes, Route } from 'react-router-dom'
import Layout from './shared/Layout'
import LoginPage from './features/auth/LoginPage'
import RegisterPage from './features/auth/RegisterPage'
import RequireAuth from './features/auth/RequireAuth'
import SettingsPage from './features/settings/SettingsPage'
import InterestsPage from './features/auth/InterestsPage'
import EditProfilePage from './features/settings/EditProfilePage'
import EditAvatarPage from './features/settings/EditAvatarPage'
import DisplayModePage from './features/settings/DisplayModePage'

function HomePlaceholder() {
  return (
    <div className="rounded border border-border bg-surface p-4">
      Home feed goes here.
    </div>
  )
}

function NotFound() {
  return (
    <div className="rounded border border-border bg-surface p-4">
      This page has not been built yet.
    </div>
  )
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
        <Route path="/" element={<HomePlaceholder />} />
        <Route element={<RequireAuth />}>
          <Route path="/settings" element={<SettingsPage />} />
          <Route path="/settings/profile" element={<EditProfilePage />} />
          <Route path="/settings/display" element={<DisplayModePage />} />
        </Route>
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  )
}

export default App
