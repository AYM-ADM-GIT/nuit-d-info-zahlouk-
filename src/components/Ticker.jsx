import { SPOTS } from '../data/spots'

export default function Ticker() {
  const items = [...SPOTS, ...SPOTS, ...SPOTS, ...SPOTS]

  return (
    <div className="ticker relative overflow-hidden border-y border-white/8 bg-white/[0.02] py-4">
      <div className="ticker-track gap-10 whitespace-nowrap">
        {items.map((s, i) => (
          <span
            key={`${s.id}-${i}`}
            className="flex items-center gap-3 text-sm tracking-wide text-white/45"
          >
            <span className="h-1.5 w-1.5 rounded-full bg-foam/70" />
            <span className="text-white/80">{s.name}</span>
            <span className="text-white/30">{s.city}</span>
          </span>
        ))}
      </div>
      <div className="pointer-events-none absolute inset-y-0 left-0 w-24 bg-gradient-to-r from-abyss to-transparent" />
      <div className="pointer-events-none absolute inset-y-0 right-0 w-24 bg-gradient-to-l from-abyss to-transparent" />
    </div>
  )
}
