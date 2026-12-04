export default function Stars({ value = 0, onChange, size = 'text-base', label = 'Note de la session' }) {
  const interactive = typeof onChange === 'function'

  return (
    <div
      className="flex items-center gap-0.5"
      role={interactive ? 'group' : 'img'}
      aria-label={interactive ? label : `${value} sur 5`}
    >
      {[1, 2, 3, 4, 5].map((n) =>
        interactive ? (
          <button
            key={n}
            type="button"
            onClick={() => onChange(n)}
            aria-pressed={n <= value}
            aria-label={`${n} étoile${n > 1 ? 's' : ''}`}
            className={`${size} leading-none transition ${
              n <= value ? 'text-sun' : 'text-white/20 hover:text-white/45'
            }`}
          >
            ★
          </button>
        ) : (
          <span
            key={n}
            aria-hidden="true"
            className={`${size} leading-none ${n <= value ? 'text-sun' : 'text-white/15'}`}
          >
            ★
          </span>
        ),
      )}
    </div>
  )
}
