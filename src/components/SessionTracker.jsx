import ReportForm from './ReportForm'
import useReveal from '../hooks/useReveal'

// Section de la page d'accueil : le rapport peut être rempli sans compte,
// la connexion s'ouvre à l'envoi et le rapport part automatiquement.
export default function SessionTracker() {
  const ref = useReveal()

  return (
    <section id="session" className="relative py-20 sm:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-8">
        <div ref={ref} className="reveal max-w-2xl">
          <p className="text-xs tracking-[0.2em] text-foam uppercase">Rapport de session</p>
          <h2 className="mt-3 font-display text-3xl font-semibold tracking-tight sm:text-4xl">
            Enregistre ta session, <span className="text-gradient">nourris la recherche</span>
          </h2>
          <p className="mt-3 text-sm text-white/60 sm:text-base">
            Spot, horaires, fréquentation, produits utilisés, pollution observée et note de
            l'expérience : les données de la fiche de terrain Surfrider, en 30 secondes. Chaque
            rapport alimente la fiche du spot et le plaidoyer européen.
          </p>
        </div>

        <ReportForm />
      </div>
    </section>
  )
}
