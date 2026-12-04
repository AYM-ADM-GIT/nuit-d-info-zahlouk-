import useReveal from '../hooks/useReveal'

const STEPS = [
  {
    tag: 'Conditions',
    title: 'Conditions mondiales',
    text: "Météo, vent, houle et température de l'eau en direct, pour n'importe quel spot cherché dans le monde.",
    icon: '🌊',
    href: '#conditions',
  },
  {
    tag: 'Rapports',
    title: 'Rapport de session',
    text: 'Spot, horaires, durée, fréquentation, bateaux, produits utilisés, pollution observée et note de l’expérience.',
    icon: '⏱️',
    href: '#session',
  },
  {
    tag: 'Données',
    title: 'Fiches spots & plaidoyer',
    text: 'Chaque rapport enrichit la fiche du spot — notes et observations de la communauté — et les données agrégées du plaidoyer.',
    icon: '📊',
    href: '#spots',
  },
]

export default function Roadmap() {
  const ref = useReveal()

  return (
    <section id="roadmap" className="relative py-16 sm:py-24">
      <div className="pointer-events-none absolute inset-x-0 top-1/2 -z-10 h-72 bg-gradient-to-r from-foam/5 via-aqua/10 to-transparent blur-3xl" />
      <div className="mx-auto max-w-7xl px-4 sm:px-8">
        <div ref={ref} className="reveal max-w-2xl">
          <p className="text-xs tracking-[0.2em] text-sun uppercase">Le parcours</p>
          <h2 className="mt-3 font-display text-3xl font-semibold tracking-tight sm:text-4xl">
            Trois usages, une seule app
          </h2>
          <p className="mt-3 text-sm text-white/60 sm:text-base">
            Préparer sa session, la documenter, puis transmettre ce que l'on voit à l'eau :
            l'observation terrain qui nourrit le plaidoyer pour la qualité des eaux.
          </p>
        </div>

        <div className="mt-8 grid gap-3 sm:gap-4 md:grid-cols-3">
          {STEPS.map((s, i) => (
            <a
              key={s.title}
              href={s.href}
              className="lift group relative rounded-2xl border border-white/10 bg-gradient-to-b from-white/[0.05] to-transparent p-5 sm:p-6"
              style={{ transitionDelay: `${i * 60}ms` }}
            >
              <div className="flex items-center justify-between">
                <span className="grid h-11 w-11 place-items-center rounded-xl border border-white/10 bg-white/5 text-xl transition group-hover:border-foam/40">
                  {s.icon}
                </span>
                <span className="rounded-full border border-white/10 px-2.5 py-1 text-[11px] text-white/45">
                  {s.tag}
                </span>
              </div>
              <h3 className="mt-4 font-display text-lg font-semibold">{s.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-white/55">{s.text}</p>
              <div className="mt-5 h-px w-full bg-white/8">
                <div className="h-px w-0 bg-gradient-to-r from-foam to-aqua transition-all duration-700 group-hover:w-full" />
              </div>
            </a>
          ))}
        </div>
      </div>
    </section>
  )
}
