import { Link, useNavigate } from 'react-router-dom'
import Avatar from '../../shared/Avatar'
import { useAuth } from '../auth/AuthContext'

function SettingsLink({ to, title, description }) {
  return (
    <Link
      to={to}
      className="flex items-center justify-between border-t border-border px-4 py-3 hover:bg-surface-hover"
    >
      <div>
        <p className="font-medium">{title}</p>
        <p className="text-sm text-muted">{description}</p>
      </div>
      <span className="text-muted">›</span>
    </Link>
  )
}

function SettingsPage() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  function handleLogout() {
    logout()
    navigate('/login')
  }

  return (
    <div>
      <h1 className="mb-4 text-2xl font-bold">Settings</h1>

      <div className="mb-4 rounded border border-border bg-surface">
        <div className="flex items-center gap-4 p-4">
          <Avatar user={user} size={56} />
          <div>
            <p className="font-bold">{user.displayName}</p>
            <p className="text-sm text-muted">u/{user.username}</p>
            <p className="text-sm text-muted">{user.email}</p>
          </div>
        </div>
        <SettingsLink
          to="/settings/profile"
          title="Edit profile"
          description="Change your display name and bio"
        />
        <SettingsLink
          to="/avatar"
          title="Edit avatar"
          description="Customize how your avatar looks"
        />
        <SettingsLink
          to="/settings/display"
          title="Display mode"
          description="Switch between light and dark"
        />
      </div>

      <button
        onClick={handleLogout}
        className="rounded-full border border-primary px-6 py-2 font-bold text-primary hover:bg-surface-hover"
      >
        Log out
      </button>
    </div>
  )
}

export default SettingsPage
