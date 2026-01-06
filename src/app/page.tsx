import Link from "next/link";

export default function Home() {
  return (
    <div className="min-h-screen bg-bg">
      {/* Navigation */}
      <nav className="fixed top-0 left-0 right-0 z-50 border-b border-border bg-bg/90 backdrop-blur-xl">
        <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-orange flex items-center justify-center shadow-[0_4px_20px_rgba(255,102,0,0.3)]">
              <span className="text-black font-bold text-lg font-display">M</span>
            </div>
            <span className="font-semibold text-lg font-display tracking-tight">moqup</span>
          </Link>

          <div className="hidden md:flex items-center gap-8">
            <a href="#features" className="text-text-secondary hover:text-orange transition-colors text-sm">
              Fonctionnalités
            </a>
            <a href="#pricing" className="text-text-secondary hover:text-orange transition-colors text-sm">
              Tarifs
            </a>
          </div>

          <div className="flex items-center gap-3">
            <Link href="/login" className="btn btn-ghost text-sm">
              Connexion
            </Link>
            <Link href="/signup" className="btn btn-primary text-sm">
              Commencer
            </Link>
          </div>
        </div>
      </nav>

      {/* Hero */}
      <section className="pt-36 pb-24 px-6">
        <div className="max-w-4xl mx-auto text-center">
          {/* Badge */}
          <div className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-orange-subtle border border-orange/30 mb-10 shadow-[0_4px_20px_rgba(255,102,0,0.15)]">
            <span className="w-2 h-2 rounded-full bg-orange animate-pulse shadow-[0_0_10px_rgba(255,102,0,0.8)]" />
            <span className="text-sm text-orange font-medium tracking-wide">Nouveau : Annotations vidéo avec timestamp</span>
          </div>

          <h1 className="text-display md:text-[5rem] lg:text-[6rem] mb-8">
            Les retours clients,
            <br />
            <span className="text-gradient">simplifiés.</span>
          </h1>

          <p className="text-body-lg text-text-secondary max-w-2xl mx-auto mb-12">
            Partagez vos maquettes, recevez des annotations précises directement sur vos fichiers.
            <span className="text-orange font-medium"> Fini les emails interminables.</span>
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-5">
            <Link href="/signup" className="btn btn-primary px-10 py-4 text-base font-semibold">
              Commencer gratuitement
            </Link>
            <a href="#demo" className="btn btn-secondary px-10 py-4 text-base font-medium">
              Voir la démo
            </a>
          </div>

          <p className="mt-8 text-small text-text-muted tracking-wide">
            Gratuit jusqu&apos;à 2 projets • Pas de carte bancaire requise
          </p>
        </div>
      </section>

      {/* Preview avec glow */}
      <section className="px-6 pb-24">
        <div className="max-w-5xl mx-auto">
          <div className="relative rounded-3xl overflow-hidden border border-border bg-bg-card p-3 shadow-[0_20px_80px_rgba(255,102,0,0.1)]">
            {/* Glow effect */}
            <div className="absolute -top-40 left-1/2 -translate-x-1/2 w-96 h-96 bg-orange/20 rounded-full blur-[100px] pointer-events-none" />

            <div className="relative rounded-2xl overflow-hidden bg-bg-elevated border border-border">
              {/* Browser header */}
              <div className="h-12 bg-bg-subtle border-b border-border flex items-center px-4 gap-2">
                <div className="flex gap-2">
                  <div className="w-3 h-3 rounded-full bg-[#ff5f57]" />
                  <div className="w-3 h-3 rounded-full bg-[#febc2e]" />
                  <div className="w-3 h-3 rounded-full bg-[#28c840]" />
                </div>
                <div className="flex-1 flex justify-center">
                  <div className="px-4 py-1.5 rounded-lg bg-bg border border-border text-xs text-text-muted">
                    app.moqup.io/projects/design-system
                  </div>
                </div>
              </div>

              {/* App content */}
              <div className="aspect-[16/9] bg-bg flex">
                {/* Sidebar */}
                <div className="w-64 border-r border-border p-4 hidden md:block">
                  <div className="space-y-2">
                    {["Homepage v2", "Mobile App", "Logo final"].map((item, i) => (
                      <div
                        key={item}
                        className={`p-3 rounded-xl text-sm transition-all ${
                          i === 0
                            ? "bg-orange-muted text-orange border border-orange/30 shadow-[0_4px_15px_rgba(255,102,0,0.2)]"
                            : "text-text-secondary hover:bg-bg-subtle"
                        }`}
                      >
                        {item}
                      </div>
                    ))}
                  </div>
                </div>

                {/* Main viewer */}
                <div className="flex-1 flex items-center justify-center p-8 relative">
                  <div className="w-full max-w-md aspect-[4/3] bg-bg-subtle rounded-xl border border-border relative shadow-lg">
                    {/* Annotations avec glow */}
                    <div className="absolute top-[20%] left-[30%] w-7 h-7 rounded-full bg-orange flex items-center justify-center text-xs font-bold text-black shadow-[0_4px_20px_rgba(255,102,0,0.5)] cursor-pointer hover:scale-110 transition-transform">
                      1
                    </div>
                    <div className="absolute top-[60%] left-[70%] w-7 h-7 rounded-full bg-orange flex items-center justify-center text-xs font-bold text-black shadow-[0_4px_20px_rgba(255,102,0,0.5)] cursor-pointer hover:scale-110 transition-transform">
                      2
                    </div>
                  </div>
                </div>

                {/* Comments sidebar */}
                <div className="w-72 border-l border-border p-4 hidden lg:block">
                  <div className="text-sm font-medium mb-4 flex items-center gap-2">
                    <span className="text-orange">●</span> Annotations (2)
                  </div>
                  <div className="space-y-3">
                    <div className="p-4 rounded-xl bg-bg-subtle border border-border">
                      <div className="flex items-center gap-2 mb-2">
                        <div className="w-6 h-6 rounded-full bg-orange-muted flex items-center justify-center text-xs text-orange font-bold">1</div>
                        <span className="text-sm font-medium">Client</span>
                      </div>
                      <p className="text-sm text-text-secondary">Le logo est trop petit ici</p>
                    </div>
                    <div className="p-4 rounded-xl bg-bg-subtle border border-border">
                      <div className="flex items-center gap-2 mb-2">
                        <div className="w-6 h-6 rounded-full bg-orange-muted flex items-center justify-center text-xs text-orange font-bold">2</div>
                        <span className="text-sm font-medium">Client</span>
                      </div>
                      <p className="text-sm text-text-secondary">J&apos;adore cette partie !</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="py-24 px-6 border-t border-border">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-16">
            <p className="text-caption text-orange mb-4">Fonctionnalités</p>
            <h2 className="text-headline mb-5">
              Tout ce dont vous avez besoin
            </h2>
            <p className="text-body-lg text-text-secondary max-w-2xl mx-auto">
              Des outils simples et puissants pour gérer vos retours clients.
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-6">
            {/* Annotations précises */}
            <div className="card card-interactive p-8">
              <div className="w-14 h-14 rounded-2xl bg-orange-muted flex items-center justify-center mb-6 shadow-[0_4px_20px_rgba(255,102,0,0.15)]">
                <svg width="28" height="28" viewBox="0 0 24 24" fill="none">
                  <circle cx="12" cy="10" r="3" stroke="var(--orange)" strokeWidth="2"/>
                  <path d="M12 2C7.58 2 4 5.58 4 10c0 5.25 8 12 8 12s8-6.75 8-12c0-4.42-3.58-8-8-8z" stroke="var(--orange)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
              </div>
              <h3 className="text-title mb-3">Annotations précises</h3>
              <p className="text-body text-text-secondary">
                Cliquez n&apos;importe où sur l&apos;image pour laisser un commentaire avec les coordonnées exactes.
              </p>
            </div>

            {/* Vidéos + Timestamp */}
            <div className="card card-interactive p-8">
              <div className="w-14 h-14 rounded-2xl bg-orange-muted flex items-center justify-center mb-6 shadow-[0_4px_20px_rgba(255,102,0,0.15)]">
                <svg width="28" height="28" viewBox="0 0 24 24" fill="none">
                  <rect x="2" y="4" width="20" height="16" rx="2" stroke="var(--orange)" strokeWidth="2"/>
                  <path d="M10 9l5 3-5 3V9z" fill="var(--orange)"/>
                </svg>
              </div>
              <h3 className="text-title mb-3">Vidéos + Timestamp</h3>
              <p className="text-body text-text-secondary">
                Annotez vos vidéos avec des commentaires liés au timecode. Parfait pour le motion design.
              </p>
            </div>

            {/* Lien de partage */}
            <div className="card card-interactive p-8">
              <div className="w-14 h-14 rounded-2xl bg-orange-muted flex items-center justify-center mb-6 shadow-[0_4px_20px_rgba(255,102,0,0.15)]">
                <svg width="28" height="28" viewBox="0 0 24 24" fill="none">
                  <path d="M10 13a5 5 0 007.54.54l3-3a5 5 0 00-7.07-7.07l-1.72 1.71" stroke="var(--orange)" strokeWidth="2" strokeLinecap="round"/>
                  <path d="M14 11a5 5 0 00-7.54-.54l-3 3a5 5 0 007.07 7.07l1.71-1.71" stroke="var(--orange)" strokeWidth="2" strokeLinecap="round"/>
                </svg>
              </div>
              <h3 className="text-title mb-3">Lien de partage</h3>
              <p className="text-body text-text-secondary">
                Partagez un lien unique à vos clients. Pas de compte requis pour eux.
              </p>
            </div>

            {/* Branding personnalisé */}
            <div className="card card-interactive p-8">
              <div className="w-14 h-14 rounded-2xl bg-orange-muted flex items-center justify-center mb-6 shadow-[0_4px_20px_rgba(255,102,0,0.15)]">
                <svg width="28" height="28" viewBox="0 0 24 24" fill="none">
                  <circle cx="12" cy="12" r="10" stroke="var(--orange)" strokeWidth="2"/>
                  <circle cx="12" cy="12" r="4" stroke="var(--orange)" strokeWidth="2"/>
                  <path d="M12 2v4M12 18v4M2 12h4M18 12h4" stroke="var(--orange)" strokeWidth="2" strokeLinecap="round"/>
                </svg>
              </div>
              <h3 className="text-title mb-3">Branding personnalisé</h3>
              <p className="text-body text-text-secondary">
                Votre logo, vos couleurs. Vos clients pensent utiliser votre propre outil.
              </p>
            </div>

            {/* Versioning */}
            <div className="card card-interactive p-8">
              <div className="w-14 h-14 rounded-2xl bg-orange-muted flex items-center justify-center mb-6 shadow-[0_4px_20px_rgba(255,102,0,0.15)]">
                <svg width="28" height="28" viewBox="0 0 24 24" fill="none">
                  <path d="M12 8v4l3 3" stroke="var(--orange)" strokeWidth="2" strokeLinecap="round"/>
                  <path d="M3.05 11a9 9 0 1118 2" stroke="var(--orange)" strokeWidth="2" strokeLinecap="round"/>
                  <path d="M3 17v-6h6" stroke="var(--orange)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
              </div>
              <h3 className="text-title mb-3">Versioning</h3>
              <p className="text-body text-text-secondary">
                Gardez un historique de toutes vos versions. Comparez v1 vs v2 facilement.
              </p>
            </div>

            {/* Validation */}
            <div className="card card-interactive p-8">
              <div className="w-14 h-14 rounded-2xl bg-orange-muted flex items-center justify-center mb-6 shadow-[0_4px_20px_rgba(255,102,0,0.15)]">
                <svg width="28" height="28" viewBox="0 0 24 24" fill="none">
                  <path d="M9 12l2 2 4-4" stroke="var(--orange)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                  <rect x="3" y="3" width="18" height="18" rx="3" stroke="var(--orange)" strokeWidth="2"/>
                </svg>
              </div>
              <h3 className="text-title mb-3">Validation</h3>
              <p className="text-body text-text-secondary">
                Statuts clairs : En review, Validé, Modifications demandées.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Pricing */}
      <section id="pricing" className="py-24 px-6 border-t border-border">
        <div className="max-w-4xl mx-auto">
          <div className="text-center mb-16">
            <p className="text-caption text-orange mb-4">Tarifs</p>
            <h2 className="text-headline mb-5">
              Tarifs simples
            </h2>
            <p className="text-body-lg text-text-secondary">
              Commencez gratuitement, passez Pro quand vous êtes prêt.
            </p>
          </div>

          <div className="grid md:grid-cols-2 gap-8">
            {/* Free */}
            <div className="card p-8">
              <div className="mb-6">
                <h3 className="text-title mb-2">Gratuit</h3>
                <p className="text-small text-text-muted">Pour démarrer</p>
              </div>
              <div className="mb-8">
                <span className="text-[3.5rem] font-extrabold tracking-tighter">0€</span>
                <span className="text-text-muted font-medium">/mois</span>
              </div>
              <ul className="space-y-4 mb-10">
                {["2 projets actifs", "1 Go de stockage", "Annotations illimitées", "Watermark Moqup"].map((item) => (
                  <li key={item} className="flex items-center gap-3">
                    <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
                      <path d="M6 10l3 3 5-6" stroke="var(--orange)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                    </svg>
                    <span className="text-body text-text-secondary">{item}</span>
                  </li>
                ))}
              </ul>
              <Link href="/signup" className="btn btn-secondary w-full py-4 font-semibold">
                Commencer gratuitement
              </Link>
            </div>

            {/* Pro */}
            <div className="card p-8 border-orange relative overflow-hidden shadow-[0_20px_60px_rgba(255,102,0,0.15)]">
              {/* Glow */}
              <div className="absolute -top-20 -right-20 w-40 h-40 bg-orange/20 rounded-full blur-[60px] pointer-events-none" />

              <div className="relative">
                <div className="absolute -top-2 right-0">
                  <span className="badge badge-orange">Populaire</span>
                </div>
                <div className="mb-6">
                  <h3 className="text-title mb-2">Pro</h3>
                  <p className="text-small text-text-muted">Pour les freelances sérieux</p>
                </div>
                <div className="mb-8">
                  <span className="text-[3.5rem] font-extrabold tracking-tighter text-orange">9€</span>
                  <span className="text-text-muted font-medium">/mois</span>
                </div>
                <ul className="space-y-4 mb-10">
                  {[
                    "Projets illimités",
                    "50 Go de stockage",
                    "Sans watermark",
                    "Branding personnalisé",
                    "Support prioritaire",
                  ].map((item) => (
                    <li key={item} className="flex items-center gap-3">
                      <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
                        <path d="M6 10l3 3 5-6" stroke="var(--orange)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                      </svg>
                      <span className="text-body text-text-secondary">{item}</span>
                    </li>
                  ))}
                </ul>
                <Link href="/signup" className="btn btn-primary w-full py-4 font-semibold">
                  Essayer Pro
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-24 px-6 border-t border-border relative overflow-hidden">
        {/* Background glow */}
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[400px] bg-orange/10 rounded-full blur-[120px] pointer-events-none" />

        <div className="relative max-w-2xl mx-auto text-center">
          <h2 className="text-headline mb-6">
            Prêt à <span className="text-gradient">simplifier</span> vos retours ?
          </h2>
          <p className="text-body-lg text-text-secondary mb-10">
            Rejoignez les freelances qui gagnent du temps sur chaque projet.
          </p>
          <Link href="/signup" className="btn btn-primary px-12 py-5 text-lg font-semibold">
            Créer mon compte gratuit
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-10 px-6 border-t border-border">
        <div className="max-w-6xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-lg bg-orange flex items-center justify-center shadow-[0_2px_10px_rgba(255,102,0,0.3)]">
              <span className="text-black font-bold text-sm font-display">M</span>
            </div>
            <span className="font-medium font-display tracking-tight">moqup</span>
          </div>
          <p className="text-text-muted text-sm">
            © 2025 Moqup. Fait avec <span className="text-orange">♥</span> pour les créatifs.
          </p>
        </div>
      </footer>
    </div>
  );
}
