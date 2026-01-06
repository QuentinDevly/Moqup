"use client";

import { useState } from "react";

// Polices pour les titres et sous-titres
const headingFonts = [
  { name: "Playfair Display", class: "font-playfair", style: "Serif elegant classique" },
  { name: "Cormorant Garamond", class: "font-cormorant", style: "Raffine, calligraphique" },
  { name: "Libre Baskerville", class: "font-baskerville", style: "Classique anglais" },
  { name: "Lora", class: "font-lora", style: "Moderne, brush strokes" },
  { name: "Crimson Pro", class: "font-crimson", style: "Contemporain" },
  { name: "DM Serif Display", class: "font-dm-serif", style: "Display moderne" },
  { name: "Fraunces", class: "font-fraunces", style: "Wonky, personnalite" },
  { name: "Instrument Serif", class: "font-instrument", style: "Minimaliste moderne" },
  { name: "EB Garamond", class: "font-garamond", style: "Classique francais" },
  { name: "Bodoni Moda", class: "font-bodoni", style: "High fashion" },
  { name: "Sorts Mill Goudy", class: "font-goudy", style: "Oldstyle elegant" },
  { name: "Spectral", class: "font-spectral", style: "Lisible ecrans" },
];

// Polices pour les elements display (logo, hero, brand)
const displayFonts = [
  { name: "Abril Fatface", class: "font-abril", style: "Bold, editorial" },
  { name: "Bebas Neue", class: "font-bebas", style: "Sans-serif bold" },
  { name: "Cinzel", class: "font-cinzel", style: "Romain majuscule" },
  { name: "Poiret One", class: "font-poiret", style: "Art deco, elegant" },
  { name: "Yeseva One", class: "font-yeseva", style: "Decoratif elegant" },
  { name: "Lobster", class: "font-lobster", style: "Script moderne" },
  { name: "Pacifico", class: "font-pacifico", style: "Brush casual" },
  { name: "Sacramento", class: "font-sacramento", style: "Script fin" },
  { name: "Great Vibes", class: "font-great-vibes", style: "Calligraphie elegante" },
  { name: "Satisfy", class: "font-satisfy", style: "Brush elegant" },
  { name: "Tenor Sans", class: "font-tenor", style: "Sans-serif elegant" },
  { name: "Josefin Sans", class: "font-josefin", style: "Geometrique retro" },
  // On garde aussi les serifs si on veut les utiliser en display
  { name: "Playfair Display", class: "font-playfair", style: "Serif classique" },
  { name: "Bodoni Moda", class: "font-bodoni", style: "High fashion" },
  { name: "DM Serif Display", class: "font-dm-serif", style: "Display moderne" },
  { name: "Fraunces", class: "font-fraunces", style: "Wonky, unique" },
];

export default function TestFontsPage() {
  const [displayFont, setDisplayFont] = useState(11); // Josefin Sans par defaut
  const [headingFont, setHeadingFont] = useState(3); // Lora par defaut

  return (
    <div className="min-h-screen bg-bg p-6 pb-32">
      {/* Font selectors */}
      <div className="max-w-6xl mx-auto mb-12 space-y-8">
        <h1 className="text-2xl font-semibold text-text font-body">
          Systeme typographique a 3 niveaux
        </h1>

        {/* Display font selector */}
        <div>
          <h2 className="text-lg font-medium text-orange mb-3">
            1. DISPLAY — Logo, hero, statements
          </h2>
          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-2">
            {displayFonts.map((font, index) => (
              <button
                key={`display-${font.name}-${index}`}
                onClick={() => setDisplayFont(index)}
                className={`p-3 rounded-xl text-left transition-all ${
                  displayFont === index
                    ? "bg-orange text-black"
                    : "bg-bg-card border border-border hover:border-orange"
                }`}
              >
                <div className={`text-lg ${font.class}`}>Aa</div>
                <div className="text-xs font-medium mt-1 truncate">{font.name}</div>
                <div className="text-[10px] text-text-muted truncate">{font.style}</div>
              </button>
            ))}
          </div>
        </div>

        {/* Heading font selector */}
        <div>
          <h2 className="text-lg font-medium text-orange mb-3">
            2. HEADINGS — Titres, sous-titres
          </h2>
          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-2">
            {headingFonts.map((font, index) => (
              <button
                key={`heading-${font.name}`}
                onClick={() => setHeadingFont(index)}
                className={`p-3 rounded-xl text-left transition-all ${
                  headingFont === index
                    ? "bg-orange text-black"
                    : "bg-bg-card border border-border hover:border-orange"
                }`}
              >
                <div className={`text-lg ${font.class}`}>Aa</div>
                <div className="text-xs font-medium mt-1 truncate">{font.name}</div>
                <div className="text-[10px] text-text-muted truncate">{font.style}</div>
              </button>
            ))}
          </div>
        </div>

        {/* Body info */}
        <div>
          <h2 className="text-lg font-medium text-text-muted mb-3">
            3. BODY — Urbanist (fixe)
          </h2>
          <div className="bg-bg-card border border-border rounded-xl p-4 inline-block">
            <div className="text-lg font-body">Aa Bb Cc — Urbanist</div>
            <div className="text-xs text-text-muted mt-1">Texte courant, paragraphes, labels</div>
          </div>
        </div>
      </div>

      {/* Preview */}
      <div className="max-w-6xl mx-auto space-y-16">

        {/* Hero section */}
        <section className="text-center py-20 relative">
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[400px] bg-orange/5 rounded-full blur-[120px] pointer-events-none" />
          <div className="relative">
            <p className="text-caption text-orange mb-4 font-body">PLATEFORME DE REVIEW</p>

            {/* DISPLAY FONT */}
            <h1
              className={`text-6xl md:text-8xl mb-6 ${displayFonts[displayFont].class}`}
              style={{ lineHeight: 1.05, fontWeight: 400 }}
            >
              Moqup
            </h1>

            {/* HEADING FONT */}
            <p
              className={`text-2xl md:text-3xl text-text-secondary mb-8 ${headingFonts[headingFont].class}`}
              style={{ fontWeight: 400 }}
            >
              Les retours clients, simplifies
            </p>

            {/* BODY */}
            <p className="text-lg text-text-muted max-w-xl mx-auto font-body">
              Partagez vos maquettes, recevez des annotations precises, livrez plus vite. L'outil de review pour freelances creatifs.
            </p>

            <button className="btn btn-primary mt-8">Commencer gratuitement</button>
          </div>
        </section>

        {/* Section title + cards */}
        <section>
          {/* HEADING FONT for section title */}
          <h2 className={`text-4xl mb-3 ${headingFonts[headingFont].class}`} style={{ fontWeight: 500 }}>
            Fonctionnalites
          </h2>
          <p className="text-text-secondary mb-8 font-body">
            Tout ce dont vous avez besoin pour gerer vos retours clients.
          </p>

          <div className="grid md:grid-cols-3 gap-6">
            {[
              { title: "Annotations", desc: "Cliquez directement sur vos maquettes pour laisser des commentaires precis." },
              { title: "Collaboration", desc: "Invitez votre equipe et vos clients a commenter en temps reel." },
              { title: "Versioning", desc: "Gardez l'historique de toutes les versions de vos fichiers." },
            ].map((item, i) => (
              <div key={item.title} className="card p-6">
                <div className="w-12 h-12 rounded-xl bg-orange-muted flex items-center justify-center mb-4">
                  <span className="text-orange text-xl font-bold">{i + 1}</span>
                </div>
                {/* HEADING FONT for card titles */}
                <h3 className={`text-xl mb-2 ${headingFonts[headingFont].class}`} style={{ fontWeight: 500 }}>
                  {item.title}
                </h3>
                {/* BODY */}
                <p className="text-text-secondary font-body text-sm">
                  {item.desc}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Quote - uses DISPLAY */}
        <section className="text-center py-16 border-y border-border relative">
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[400px] h-[200px] bg-orange/5 rounded-full blur-[80px] pointer-events-none" />
          <blockquote
            className={`text-3xl md:text-4xl text-text max-w-3xl mx-auto relative ${displayFonts[displayFont].class}`}
            style={{ fontWeight: 400, fontStyle: "italic", lineHeight: 1.3 }}
          >
            "Le meilleur outil pour gerer mes retours clients"
          </blockquote>
          <p className="mt-6 text-text-muted font-body">— Marie, Designer Freelance</p>
        </section>

        {/* Mixed content */}
        <section className="grid md:grid-cols-2 gap-12 items-center">
          <div>
            <p className="text-caption text-orange mb-3 font-body">POURQUOI MOQUP</p>
            {/* HEADING */}
            <h2 className={`text-3xl md:text-4xl mb-4 ${headingFonts[headingFont].class}`} style={{ fontWeight: 500 }}>
              Creez, partagez, iterez
            </h2>
            {/* BODY */}
            <p className="text-lg text-text-secondary mb-6 font-body">
              Une experience fluide pour vous et vos clients. Fini les emails interminables et les fichiers Word annotes.
            </p>
            <button className="btn btn-primary">Decouvrir</button>
          </div>
          <div className="card p-8 text-center">
            <div className="text-6xl mb-4">📊</div>
            {/* HEADING */}
            <h3 className={`text-2xl mb-2 ${headingFonts[headingFont].class}`} style={{ fontWeight: 500 }}>
              Analytics inclus
            </h3>
            {/* BODY */}
            <p className="text-text-secondary font-body">
              Suivez l'engagement de vos clients en temps reel.
            </p>
          </div>
        </section>

        {/* Pricing */}
        <section>
          <div className="text-center mb-12">
            {/* HEADING */}
            <h2 className={`text-4xl mb-4 ${headingFonts[headingFont].class}`} style={{ fontWeight: 500 }}>
              Tarifs simples
            </h2>
            {/* BODY */}
            <p className="text-text-secondary text-lg font-body">
              Commencez gratuitement, evoluez selon vos besoins
            </p>
          </div>
          <div className="grid md:grid-cols-3 gap-6">
            {[
              { name: "Free", price: "0€", desc: "Pour demarrer" },
              { name: "Solo", price: "9€", desc: "Pour les pros" },
              { name: "Team", price: "29€", desc: "Pour les equipes" },
            ].map((plan, i) => (
              <div key={plan.name} className={`card p-6 text-center ${i === 1 ? "border-orange" : ""}`}>
                {/* HEADING */}
                <h3 className={`text-2xl mb-2 ${headingFonts[headingFont].class}`} style={{ fontWeight: 500 }}>
                  {plan.name}
                </h3>
                {/* DISPLAY for price */}
                <div className={`text-5xl text-orange mb-2 ${displayFonts[displayFont].class}`} style={{ fontWeight: 400 }}>
                  {plan.price}
                </div>
                {/* BODY */}
                <p className="text-text-muted font-body mb-4">{plan.desc}</p>
                <button className={`btn w-full ${i === 1 ? "btn-primary" : "btn-secondary"}`}>
                  Choisir
                </button>
              </div>
            ))}
          </div>
        </section>

        {/* Footer */}
        <footer className="text-center py-12 border-t border-border">
          {/* DISPLAY */}
          <div className={`text-4xl mb-4 ${displayFonts[displayFont].class}`} style={{ fontWeight: 400 }}>
            Moqup
          </div>
          {/* BODY */}
          <p className="text-text-muted font-body">
            Les retours clients, simplifies.
          </p>
        </footer>
      </div>

      {/* Fixed indicator */}
      <div className="fixed bottom-6 left-1/2 -translate-x-1/2 bg-bg-card border border-border rounded-2xl px-6 py-4 shadow-lg flex gap-6 items-center">
        <div>
          <span className="text-text-muted text-xs uppercase tracking-wide">Display</span>
          <div className="text-orange font-semibold">{displayFonts[displayFont].name}</div>
        </div>
        <div className="w-px h-8 bg-border"></div>
        <div>
          <span className="text-text-muted text-xs uppercase tracking-wide">Headings</span>
          <div className="text-orange font-semibold">{headingFonts[headingFont].name}</div>
        </div>
        <div className="w-px h-8 bg-border"></div>
        <div>
          <span className="text-text-muted text-xs uppercase tracking-wide">Body</span>
          <div className="text-text font-semibold">Urbanist</div>
        </div>
      </div>
    </div>
  );
}
