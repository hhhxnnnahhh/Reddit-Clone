import { Lock } from 'lucide-react'
import { useTrophies } from './trophies'

function TrophyCase() {
  const trophies = useTrophies()
  const earnedCount = trophies.filter((trophy) => trophy.earned).length

  return (
    <section className="mb-6 rounded-xl border border-border bg-surface p-4">
      <h2 className="text-lg font-bold">Trophy Case</h2>
      <p className="mb-4 text-sm text-muted">
        {earnedCount} of {trophies.length} trophies unlocked
      </p>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {trophies.map(({ id, name, description, icon: Icon, earned }) => (
          <div
            key={id}
            className={`flex flex-col items-center rounded-lg border p-3 text-center ${
              earned ? 'border-primary' : 'border-border opacity-50'
            }`}
          >
            <span
              className={`mb-2 flex h-12 w-12 items-center justify-center rounded-full ${
                earned ? 'bg-primary text-white' : 'bg-surface-hover text-muted'
              }`}
            >
              {earned ? <Icon size={24} /> : <Lock size={20} />}
            </span>
            <span className="text-sm font-bold">{name}</span>
            <span className="text-xs text-muted">{description}</span>
          </div>
        ))}
      </div>
    </section>
  )
}

export default TrophyCase
