export default function Footer() {
  return (
    <footer className="relative overflow-hidden border-t border-white/10 bg-abyss">
      <div className="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-10 sm:flex-row sm:items-center sm:justify-between sm:px-8 sm:py-12">
        <div>
          <p className="font-display text-lg font-semibold lowercase">
            zahl<span className="text-foam">ouk</span>
          </p>
          <p className="mt-2 max-w-md text-sm text-white/45">
            Le compagnon du surfeur : conditions en direct, rapports de session et signalements de
            pollution. Les rapports des surfeurs sont des observations de terrain et ne remplacent pas
            les mesures officielles de qualité de l'eau.
          </p>
        </div>
        <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm text-white/45">
          <a className="transition hover:text-foam" href="#conditions">
            Conditions
          </a>
          <a className="transition hover:text-foam" href="#spots">
            Spots
          </a>
          <a className="transition hover:text-foam" href="#session">
            Rapport
          </a>
          <a className="transition hover:text-foam" href="#dashboard">
            Mon espace
          </a>
        </div>
      </div>
    </footer>
  )
}
