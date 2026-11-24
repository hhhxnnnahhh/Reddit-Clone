import { Link } from 'react-router-dom'

function AuthCard({ title, subtitle, wide, children }) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-page px-4 py-8">
      <div
        className={`w-full rounded-lg border border-border bg-surface p-8 ${
          wide ? 'max-w-2xl' : 'max-w-sm'
        }`}
      >
        <Link to="/" className="mb-4 flex items-center gap-2 text-xl font-bold text-primary">
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-primary text-white">
            r
          </span>
          reddit
        </Link>
        <h1 className="text-2xl font-bold">{title}</h1>
        <p className="mb-6 mt-1 text-sm text-muted">{subtitle}</p>
        {children}
      </div>
    </div>
  )
}

export default AuthCard
