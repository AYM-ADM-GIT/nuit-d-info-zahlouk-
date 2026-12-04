import Waves from './Waves'
import BinaryWave from './BinaryWave'
import useReveal from '../hooks/useReveal'

export default function Hero() {
  const ref = useReveal()

  return (
    <section id="top" className="relative isolate overflow-hidden pt-28 pb-52 sm:pt-40 sm:pb-72">
      <div className="aurora -top-24 -left-32 h-[280px] w-[280px] bg-foam/30 sm:h-[420px] sm:w-[420px]" />
      <div
        className="aurora top-10 right-0 h-[240px] w-[240px] bg-aqua/25 sm:h-[380px] sm:w-[380px]"
        style={{ animationDelay: '-6s' }}
      />
      <div
        className="aurora bottom-40 left-1/3 h-[220px] w-[220px] bg-sun/20 sm:h-[300px] sm:w-[300px]"
        style={{ animationDelay: '-11s' }}
      />
      <div className="grain" />
      <BinaryWave />

      <div ref={ref} className="relative mx-auto max-w-5xl px-4 text-center sm:px-8">
        <div className="reveal inline-flex items-center gap-2 rounded-full border border-white/12 bg-white/5 px-3 py-1.5 text-[10px] font-medium tracking-wide text-white/70 sm:px-4 sm:text-xs">
          <span className="relative flex h-2 w-2">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-foam opacity-70" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-foam" />
          </span>
          Conditions live · Rapports terrain · Qualité des eaux
        </div>

        <h1 className="reveal mt-6 font-display text-[2rem] leading-[1.08] font-semibold tracking-tight sm:mt-7 sm:text-6xl lg:text-7xl">
          Surf smarter.
          <br />
          <span className="text-gradient">Protect the ocean.</span>
        </h1>

        <p className="reveal mx-auto mt-5 max-w-2xl text-sm leading-relaxed text-white/65 sm:mt-7 sm:text-lg">
                      Prépare ta session — vagues, vent, météo, partout dans le monde — puis raconte ce
            que tu as vu à l'eau. Chaque rapport aide à défendre la qualité des eaux littorales.
        </p>

        <div className="reveal mt-8 flex flex-col items-center justify-center gap-3 sm:mt-10 sm:flex-row">
          <a
            href="#session"
            className="group relative inline-flex w-full items-center justify-center gap-2 overflow-hidden rounded-full bg-foam px-7 py-3.5 text-sm font-semibold text-abyss transition hover:bg-foam/90 sm:w-auto"
          >
            <span className="relative z-10">Démarrer une session</span>
            <span className="relative z-10 transition group-hover:translate-x-1">→</span>
            <span className="absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/40 to-transparent transition-transform duration-700 group-hover:translate-x-full" />
          </a>
          <a
            href="#conditions"
            className="inline-flex w-full items-center justify-center gap-2 rounded-full border border-white/15 bg-white/5 px-7 py-3.5 text-sm font-medium text-white/85 transition hover:border-foam/40 hover:bg-white/10 sm:w-auto"
          >
            Voir les conditions
          </a>
        </div>

        <dl className="reveal mx-auto mt-12 grid max-w-3xl grid-cols-2 gap-px overflow-hidden rounded-2xl border border-white/10 bg-white/5 sm:mt-16 sm:grid-cols-4">
          {[
            { k: '∞', v: 'spots mondiaux' },
            { k: 'Live', v: 'météo & houle' },
            { k: '★', v: 'note des sessions' },
            { k: '0', v: 'clé API' },
          ].map((s) => (
            <div key={s.v} className="bg-abyss/40 px-4 py-5 sm:px-5 sm:py-6">
              <dt className="font-display text-2xl font-semibold text-foam sm:text-3xl">{s.k}</dt>
              <dd className="mt-1 text-[10px] tracking-wide text-white/50 uppercase sm:text-xs">{s.v}</dd>
            </div>
          ))}
        </dl>
      </div>

      <Waves />
    </section>
  )
}
