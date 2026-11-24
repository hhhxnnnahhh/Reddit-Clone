import { Link } from 'react-router-dom'
import { useTheme } from '../../shared/ThemeContext'

const options = [
  { value: 'light', label: 'Light', description: 'Bright background with dark text' },
  { value: 'dark', label: 'Dark', description: 'Dark background with light text' },
]

function DisplayModePage() {
  const { theme, setTheme } = useTheme()

  return (
    <div className="rounded border border-border bg-surface p-6">
      <Link to="/settings" className="text-sm font-bold text-link">
        ← Settings
      </Link>
      <h1 className="mb-1 mt-2 text-2xl font-bold">Display mode</h1>
      <p className="mb-4 text-sm text-muted">
        Choose how Reddit looks. Your choice is saved on this device.
      </p>

      <div className="flex max-w-md flex-col gap-3">
        {options.map((option) => (
          <label
            key={option.value}
            className={`flex cursor-pointer items-center gap-3 rounded border p-4 hover:bg-surface-hover ${
              theme === option.value ? 'border-primary' : 'border-border'
            }`}
          >
            <input
              type="radio"
              name="theme"
              value={option.value}
              checked={theme === option.value}
              onChange={() => setTheme(option.value)}
              className="accent-primary"
            />
            <div>
              <p className="font-medium">{option.label}</p>
              <p className="text-sm text-muted">{option.description}</p>
            </div>
          </label>
        ))}
      </div>
    </div>
  )
}

export default DisplayModePage
