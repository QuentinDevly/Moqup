'use client';

import { useState, useEffect, useRef } from 'react';
import Link from 'next/link';

// ==================== ANIMATION HOOKS ====================

function useIntersectionObserver(threshold = 0.1) {
  const ref = useRef<HTMLDivElement>(null);
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsVisible(true);
        }
      },
      { threshold }
    );

    if (ref.current) {
      observer.observe(ref.current);
    }

    return () => observer.disconnect();
  }, [threshold]);

  return { ref, isVisible };
}

// ==================== ANIMATED SHAPES ====================

function FloatingShapes() {
  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none">
      {/* Orange gradient blob */}
      <div className="absolute top-20 -right-40 w-[600px] h-[600px] rounded-full bg-gradient-to-br from-orange/20 to-transparent blur-3xl animate-pulse" />
      <div className="absolute -bottom-40 -left-40 w-[500px] h-[500px] rounded-full bg-gradient-to-tr from-orange/10 to-transparent blur-3xl" />

      {/* Geometric shapes */}
      <svg className="absolute top-40 left-10 w-20 h-20 text-orange/20 animate-spin-slow" viewBox="0 0 100 100">
        <polygon points="50,5 95,97.5 5,97.5" fill="currentColor" />
      </svg>
      <svg className="absolute top-60 right-20 w-16 h-16 text-orange/15 animate-float" viewBox="0 0 100 100">
        <rect x="10" y="10" width="80" height="80" fill="currentColor" transform="rotate(45 50 50)" />
      </svg>
      <svg className="absolute bottom-40 left-1/4 w-12 h-12 text-orange/20 animate-float-delayed" viewBox="0 0 100 100">
        <circle cx="50" cy="50" r="40" fill="currentColor" />
      </svg>
    </div>
  );
}

// ==================== HERO SECTION ====================

function HeroSection() {
  const { ref, isVisible } = useIntersectionObserver();

  return (
    <section className="relative min-h-screen flex items-center justify-center pt-20 overflow-hidden">
      <FloatingShapes />

      <div
        ref={ref}
        className={`relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 text-center transition-all duration-1000 ${
          isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-10'
        }`}
      >
        {/* Badge */}
        <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-orange-subtle border border-orange/30 mb-8">
          <span className="w-2 h-2 rounded-full bg-orange animate-pulse" />
          <span className="text-sm font-medium text-orange">Nouveau : Collaboration en temps reel</span>
        </div>

        {/* Headline */}
        <h1 className="font-display text-5xl sm:text-6xl lg:text-7xl font-semibold text-text mb-6 tracking-wide leading-tight">
          Des retours clients
          <br />
          <span className="text-gradient">sans friction</span>
        </h1>

        {/* Subtitle */}
        <p className="font-heading text-xl sm:text-2xl text-text-secondary max-w-3xl mx-auto mb-10 leading-relaxed italic">
          Partagez vos maquettes, recevez des annotations precises directement sur vos creations,
          et livrez plus vite que jamais.
        </p>

        {/* CTAs */}
        <div className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-16">
          <Link href="/auth/register" className="btn btn-primary text-lg px-8 py-4">
            Commencer gratuitement
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" className="ml-2">
              <path d="M5 12H19M19 12L12 5M19 12L12 19" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </Link>
          <button className="btn btn-secondary text-lg px-8 py-4 group">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" className="mr-2 text-orange">
              <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="2"/>
              <polygon points="10,8 16,12 10,16" fill="currentColor"/>
            </svg>
            Voir la demo
          </button>
        </div>

        {/* App Preview */}
        <div className="relative max-w-5xl mx-auto">
          {/* Glow effect */}
          <div className="absolute inset-0 bg-gradient-to-t from-orange/20 to-transparent blur-3xl transform scale-110" />

          {/* Browser Frame */}
          <div className="relative bg-bg-card rounded-2xl border border-border overflow-hidden shadow-2xl">
            {/* Browser Header */}
            <div className="flex items-center gap-2 px-4 py-3 bg-bg-elevated border-b border-border">
              <div className="flex gap-2">
                <div className="w-3 h-3 rounded-full bg-error/80" />
                <div className="w-3 h-3 rounded-full bg-warning/80" />
                <div className="w-3 h-3 rounded-full bg-success/80" />
              </div>
              <div className="flex-1 mx-4">
                <div className="bg-bg rounded-lg px-4 py-1.5 text-sm text-text-muted flex items-center gap-2">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" className="text-success">
                    <path d="M12 22C12 22 20 18 20 12V5L12 2L4 5V12C4 18 12 22 12 22Z" stroke="currentColor" strokeWidth="2"/>
                  </svg>
                  app.moqup.io/project/design-review
                </div>
              </div>
            </div>

            {/* App Content Preview */}
            <div className="relative aspect-[16/9] bg-bg-elevated">
              {/* Simulated App Interface */}
              <div className="absolute inset-0 p-6 flex gap-4">
                {/* Sidebar */}
                <div className="w-64 bg-bg-card rounded-xl border border-border p-4 flex flex-col gap-3">
                  <div className="h-8 w-32 bg-bg-subtle rounded-lg animate-pulse" />
                  <div className="flex-1 space-y-2">
                    {[1, 2, 3, 4].map((i) => (
                      <div key={i} className="h-12 bg-bg-subtle rounded-lg flex items-center px-3 gap-3">
                        <div className="w-8 h-8 bg-orange/20 rounded-lg" />
                        <div className="flex-1 space-y-1">
                          <div className="h-2 w-20 bg-border-light rounded" />
                          <div className="h-2 w-12 bg-border rounded" />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Main Canvas */}
                <div className="flex-1 bg-bg-card rounded-xl border border-border relative overflow-hidden">
                  {/* Mock Design */}
                  <div className="absolute inset-4 bg-gradient-to-br from-bg-subtle to-bg rounded-lg">
                    {/* Annotation Points */}
                    <div className="absolute top-1/4 left-1/3 animate-float">
                      <div className="relative">
                        <div className="w-8 h-8 rounded-full bg-orange flex items-center justify-center text-black font-bold text-sm shadow-orange">
                          1
                        </div>
                        <div className="absolute left-10 top-0 bg-bg-card rounded-lg px-3 py-2 border border-orange/50 shadow-lg whitespace-nowrap">
                          <p className="text-sm text-text">Agrandir ce bouton</p>
                          <p className="text-xs text-text-muted">Marie - il y a 2 min</p>
                        </div>
                      </div>
                    </div>
                    <div className="absolute top-1/2 right-1/4 animate-float-delayed">
                      <div className="relative">
                        <div className="w-8 h-8 rounded-full bg-orange flex items-center justify-center text-black font-bold text-sm shadow-orange">
                          2
                        </div>
                        <div className="absolute left-10 top-0 bg-bg-card rounded-lg px-3 py-2 border border-orange/50 shadow-lg whitespace-nowrap">
                          <p className="text-sm text-text">Changer la couleur</p>
                          <p className="text-xs text-text-muted">Thomas - il y a 5 min</p>
                        </div>
                      </div>
                    </div>
                    <div className="absolute bottom-1/4 left-1/2 animate-float">
                      <div className="relative">
                        <div className="w-8 h-8 rounded-full bg-success flex items-center justify-center text-black font-bold text-sm">
                          <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
                            <path d="M20 6L9 17L4 12" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"/>
                          </svg>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Comments Panel */}
                <div className="w-72 bg-bg-card rounded-xl border border-border p-4 flex flex-col">
                  <div className="flex items-center justify-between mb-4">
                    <span className="text-sm font-medium text-text">Commentaires</span>
                    <span className="badge badge-orange text-xs">3</span>
                  </div>
                  <div className="flex-1 space-y-3 overflow-hidden">
                    {/* Comment items */}
                    <div className="p-3 bg-bg-subtle rounded-lg border-l-2 border-orange">
                      <div className="flex items-center gap-2 mb-1">
                        <div className="w-6 h-6 rounded-full bg-orange/30" />
                        <span className="text-sm font-medium text-text">Marie</span>
                      </div>
                      <p className="text-sm text-text-secondary">Le CTA doit etre plus visible</p>
                    </div>
                    <div className="p-3 bg-bg-subtle rounded-lg">
                      <div className="flex items-center gap-2 mb-1">
                        <div className="w-6 h-6 rounded-full bg-blue-500/30" />
                        <span className="text-sm font-medium text-text">Thomas</span>
                      </div>
                      <p className="text-sm text-text-secondary">Couleur validee !</p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Cursor animation overlay */}
              <div className="absolute top-1/3 left-1/2 animate-cursor-move">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
                  <path d="M5 3L19 12L12 13L9 20L5 3Z" fill="#FF6600" stroke="#000" strokeWidth="1"/>
                </svg>
                <div className="absolute top-6 left-2 bg-orange px-2 py-1 rounded text-xs text-black font-medium whitespace-nowrap">
                  Sophie ecrit...
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

// ==================== LOGOS SECTION ====================

function LogosSection() {
  const { ref, isVisible } = useIntersectionObserver();

  const logos = [
    'Studio Creativ',
    'DesignCo',
    'Agence Nova',
    'PixelPerfect',
    'BrandLab',
    'CreativeHub',
  ];

  return (
    <section
      ref={ref}
      className={`py-20 border-y border-border bg-bg-elevated/50 transition-all duration-1000 ${
        isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-10'
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <p className="text-center text-text-muted text-sm uppercase tracking-wider mb-10">
          Ils nous font confiance
        </p>
        <div className="flex flex-wrap items-center justify-center gap-8 md:gap-16">
          {logos.map((logo, index) => (
            <div
              key={logo}
              className="text-2xl font-display font-semibold text-text-muted/40 hover:text-orange/60 transition-colors duration-300"
              style={{ animationDelay: `${index * 100}ms` }}
            >
              {logo}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

// ==================== FEATURES SECTION ====================

function FeaturesSection() {
  const { ref, isVisible } = useIntersectionObserver();

  const features = [
    {
      icon: (
        <svg width="32" height="32" viewBox="0 0 24 24" fill="none">
          <path d="M21 15V19C21 20.1 20.1 21 19 21H5C3.9 21 3 20.1 3 19V15" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
          <path d="M17 8L12 3L7 8" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
          <path d="M12 3V15" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
        </svg>
      ),
      title: 'Annotations en temps reel',
      description:
        'Vos clients annotent directement sur vos maquettes. Chaque commentaire apparait instantanement avec son contexte visuel.',
    },
    {
      icon: (
        <svg width="32" height="32" viewBox="0 0 24 24" fill="none">
          <path d="M17 21V19C17 17.9391 16.5786 16.9217 15.8284 16.1716C15.0783 15.4214 14.0609 15 13 15H5C3.93913 15 2.92172 15.4214 2.17157 16.1716C1.42143 16.9217 1 17.9391 1 19V21" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
          <circle cx="9" cy="7" r="4" stroke="currentColor" strokeWidth="2"/>
          <path d="M23 21V19C22.9993 18.1137 22.7044 17.2528 22.1614 16.5523C21.6184 15.8519 20.8581 15.3516 20 15.13" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
          <path d="M16 3.13C16.8604 3.35031 17.623 3.85071 18.1676 4.55232C18.7122 5.25392 19.0078 6.11683 19.0078 7.005C19.0078 7.89318 18.7122 8.75608 18.1676 9.45769C17.623 10.1593 16.8604 10.6597 16 10.88" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
        </svg>
      ),
      title: 'Collaboration equipe',
      description:
        'Invitez vos clients et collaborateurs. Gerez les permissions, suivez les discussions et gardez tout le monde aligne.',
    },
    {
      icon: (
        <svg width="32" height="32" viewBox="0 0 24 24" fill="none">
          <path d="M18 20V10" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
          <path d="M12 20V4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
          <path d="M6 20V14" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
        </svg>
      ),
      title: 'Analytics & Rapports',
      description:
        'Mesurez le temps de review, identifiez les blocages et exportez des rapports PDF professionnels pour vos clients.',
    },
  ];

  return (
    <section id="features" className="py-24 relative">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div
          ref={ref}
          className={`text-center mb-16 transition-all duration-1000 ${
            isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-10'
          }`}
        >
          <span className="text-caption text-orange mb-4 block">Fonctionnalites</span>
          <h2 className="font-heading text-4xl sm:text-5xl font-medium text-text mb-6">
            Tout ce dont vous avez besoin
          </h2>
          <p className="text-body-lg text-text-secondary max-w-2xl mx-auto">
            Des outils puissants pour simplifier vos reviews et accelerer vos livraisons.
          </p>
        </div>

        {/* Features Grid */}
        <div className="grid md:grid-cols-3 gap-8">
          {features.map((feature, index) => (
            <div
              key={feature.title}
              className={`group relative transition-all duration-700 ${
                isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-10'
              }`}
              style={{ transitionDelay: `${index * 150}ms` }}
            >
              {/* Glassmorphism Card */}
              <div className="h-full p-8 rounded-2xl bg-bg-card/50 backdrop-blur-xl border border-border hover:border-orange/50 transition-all duration-300 hover:shadow-orange/10 hover:shadow-2xl group-hover:-translate-y-2">
                {/* Icon */}
                <div className="w-14 h-14 rounded-xl bg-gradient-to-br from-orange/20 to-orange/5 flex items-center justify-center text-orange mb-6 group-hover:scale-110 transition-transform duration-300">
                  {feature.icon}
                </div>

                {/* Content */}
                <h3 className="font-heading text-xl font-medium text-text mb-3">
                  {feature.title}
                </h3>
                <p className="text-text-secondary leading-relaxed">
                  {feature.description}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

// ==================== HOW IT WORKS SECTION ====================

function HowItWorksSection() {
  const { ref, isVisible } = useIntersectionObserver();

  const steps = [
    {
      number: '01',
      title: 'Uploadez vos maquettes',
      description: 'Glissez-deposez vos fichiers PDF, images ou liens Figma. Tout est supporte.',
      illustration: (
        <div className="relative w-full aspect-square flex items-center justify-center">
          <div className="absolute inset-0 bg-gradient-to-br from-orange/10 to-transparent rounded-2xl" />
          <div className="relative w-32 h-40 bg-bg-subtle rounded-lg border-2 border-dashed border-orange/50 flex flex-col items-center justify-center gap-2 animate-pulse">
            <svg width="32" height="32" viewBox="0 0 24 24" fill="none" className="text-orange">
              <path d="M21 15V19C21 20.1 20.1 21 19 21H5C3.9 21 3 20.1 3 19V15" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
              <path d="M17 8L12 3L7 8" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
              <path d="M12 3V15" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
            </svg>
            <span className="text-xs text-text-muted">Deposer ici</span>
          </div>
        </div>
      ),
    },
    {
      number: '02',
      title: 'Partagez le lien',
      description: 'Un lien unique pour vos clients. Pas de compte requis pour commenter.',
      illustration: (
        <div className="relative w-full aspect-square flex items-center justify-center">
          <div className="absolute inset-0 bg-gradient-to-br from-orange/10 to-transparent rounded-2xl" />
          <div className="relative">
            <div className="bg-bg-card rounded-xl px-4 py-3 border border-border flex items-center gap-3 shadow-lg">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" className="text-success">
                <path d="M10 13C10.4295 13.5741 10.9774 14.0492 11.6066 14.3929C12.2357 14.7367 12.9315 14.9411 13.6467 14.9923C14.3618 15.0435 15.0796 14.9404 15.7513 14.6898C16.4231 14.4392 17.0331 14.0471 17.54 13.54L20.54 10.54C21.4508 9.59699 21.9548 8.33398 21.9434 7.02299C21.932 5.71201 21.4061 4.45795 20.4791 3.5309C19.5521 2.60385 18.298 2.07802 16.987 2.0666C15.676 2.05518 14.413 2.55924 13.47 3.47001L11.75 5.18001" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                <path d="M14 11C13.5705 10.4259 13.0226 9.95083 12.3934 9.60707C11.7642 9.26331 11.0685 9.05889 10.3533 9.00768C9.63816 8.95646 8.92037 9.05964 8.24861 9.31023C7.57685 9.56082 6.96684 9.95294 6.45996 10.46L3.45996 13.46C2.54917 14.403 2.04512 15.666 2.05654 16.977C2.06796 18.288 2.59379 19.5421 3.52084 20.4691C4.44789 21.3962 5.70195 21.922 7.01293 21.9334C8.32391 21.9449 9.58694 21.4408 10.53 20.53L12.24 18.82" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
              <span className="text-sm text-text-muted font-mono">moqup.io/r/abc123</span>
              <button className="p-1.5 hover:bg-bg-subtle rounded-lg transition-colors">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" className="text-text-muted">
                  <rect x="9" y="9" width="13" height="13" rx="2" stroke="currentColor" strokeWidth="2"/>
                  <path d="M5 15H4C2.89543 15 2 14.1046 2 13V4C2 2.89543 2.89543 2 4 2H13C14.1046 2 15 2.89543 15 4V5" stroke="currentColor" strokeWidth="2"/>
                </svg>
              </button>
            </div>
            <div className="absolute -bottom-4 -right-4 w-10 h-10 rounded-full bg-orange flex items-center justify-center shadow-orange animate-bounce">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" className="text-black">
                <path d="M22 2L11 13" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                <path d="M22 2L15 22L11 13L2 9L22 2Z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
            </div>
          </div>
        </div>
      ),
    },
    {
      number: '03',
      title: 'Recevez les retours',
      description: 'Annotations contextuelles, commentaires organises, notifications en temps reel.',
      illustration: (
        <div className="relative w-full aspect-square flex items-center justify-center">
          <div className="absolute inset-0 bg-gradient-to-br from-orange/10 to-transparent rounded-2xl" />
          <div className="relative space-y-3">
            {[
              { name: 'Marie', text: 'Super travail !', color: 'bg-orange/30' },
              { name: 'Thomas', text: 'Petit ajustement ici', color: 'bg-blue-500/30' },
              { name: 'Sophie', text: 'Valide !', color: 'bg-success/30' },
            ].map((comment, i) => (
              <div
                key={i}
                className="flex items-start gap-3 bg-bg-card rounded-xl p-3 border border-border shadow-md animate-slideInRight"
                style={{ animationDelay: `${i * 200}ms` }}
              >
                <div className={`w-8 h-8 rounded-full ${comment.color} flex-shrink-0`} />
                <div>
                  <p className="text-sm font-medium text-text">{comment.name}</p>
                  <p className="text-xs text-text-muted">{comment.text}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      ),
    },
  ];

  return (
    <section className="py-24 bg-bg-elevated/30">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div
          ref={ref}
          className={`text-center mb-16 transition-all duration-1000 ${
            isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-10'
          }`}
        >
          <span className="text-caption text-orange mb-4 block">Comment ca marche</span>
          <h2 className="font-heading text-4xl sm:text-5xl font-medium text-text mb-6">
            Simple comme bonjour
          </h2>
          <p className="text-body-lg text-text-secondary max-w-2xl mx-auto">
            Trois etapes pour revolutionner vos reviews clients.
          </p>
        </div>

        {/* Steps */}
        <div className="grid md:grid-cols-3 gap-8 lg:gap-12">
          {steps.map((step, index) => (
            <div
              key={step.number}
              className={`text-center transition-all duration-700 ${
                isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-10'
              }`}
              style={{ transitionDelay: `${index * 200}ms` }}
            >
              {/* Illustration */}
              <div className="mb-8">{step.illustration}</div>

              {/* Number */}
              <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-orange/10 text-orange font-display font-bold text-lg mb-4">
                {step.number}
              </div>

              {/* Content */}
              <h3 className="font-heading text-xl font-medium text-text mb-3">
                {step.title}
              </h3>
              <p className="text-text-secondary">{step.description}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

// ==================== TESTIMONIALS SECTION ====================

function TestimonialsSection() {
  const { ref, isVisible } = useIntersectionObserver();
  const [activeIndex, setActiveIndex] = useState(0);

  const testimonials = [
    {
      quote:
        "Moqup a divise par 3 le temps de validation de mes maquettes. Mes clients adorent pouvoir commenter directement sur les designs.",
      author: 'Marie Dupont',
      role: 'Designer Freelance',
      company: 'Studio Creativ',
      avatar: 'M',
    },
    {
      quote:
        "L'interface est intuitive et elegante. Enfin un outil qui comprend les besoins des creatifs. Je ne peux plus m'en passer.",
      author: 'Thomas Martin',
      role: 'Directeur Artistique',
      company: 'Agence Nova',
      avatar: 'T',
    },
    {
      quote:
        "Les rapports PDF automatiques impressionnent mes clients. Ca professionnalise enormement notre processus de review.",
      author: 'Sophie Bernard',
      role: 'UX Designer',
      company: 'PixelPerfect',
      avatar: 'S',
    },
  ];

  useEffect(() => {
    const timer = setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % testimonials.length);
    }, 5000);
    return () => clearInterval(timer);
  }, [testimonials.length]);

  return (
    <section id="testimonials" className="py-24 relative overflow-hidden">
      {/* Background decoration */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[800px] h-[400px] bg-orange/5 rounded-full blur-3xl" />

      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 relative">
        {/* Section Header */}
        <div
          ref={ref}
          className={`text-center mb-16 transition-all duration-1000 ${
            isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-10'
          }`}
        >
          <span className="text-caption text-orange mb-4 block">Temoignages</span>
          <h2 className="font-heading text-4xl sm:text-5xl font-medium text-text">
            Ce que disent nos utilisateurs
          </h2>
        </div>

        {/* Testimonial Carousel */}
        <div className="relative">
          <div className="overflow-hidden">
            <div
              className="flex transition-transform duration-500 ease-out"
              style={{ transform: `translateX(-${activeIndex * 100}%)` }}
            >
              {testimonials.map((testimonial, index) => (
                <div key={index} className="w-full flex-shrink-0 px-4">
                  <div className="bg-bg-card/50 backdrop-blur-xl rounded-3xl border border-border p-8 md:p-12 text-center">
                    {/* Quote icon */}
                    <svg
                      width="48"
                      height="48"
                      viewBox="0 0 24 24"
                      fill="none"
                      className="mx-auto mb-6 text-orange/30"
                    >
                      <path
                        d="M3 21C3 21 3 14.25 3 11.25C3 8.25 5.25 3 11.25 3L10.5 6C10.5 6 7.5 6.75 7.5 11.25V12.75H10.5V21H3Z"
                        fill="currentColor"
                      />
                      <path
                        d="M13.5 21C13.5 21 13.5 14.25 13.5 11.25C13.5 8.25 15.75 3 21.75 3L21 6C21 6 18 6.75 18 11.25V12.75H21V21H13.5Z"
                        fill="currentColor"
                      />
                    </svg>

                    {/* Quote */}
                    <blockquote className="font-heading text-xl md:text-2xl text-text leading-relaxed mb-8 italic">
                      "{testimonial.quote}"
                    </blockquote>

                    {/* Author */}
                    <div className="flex items-center justify-center gap-4">
                      <div className="w-14 h-14 rounded-full bg-gradient-to-br from-orange to-orange-light flex items-center justify-center text-black font-bold text-xl">
                        {testimonial.avatar}
                      </div>
                      <div className="text-left">
                        <p className="font-medium text-text">{testimonial.author}</p>
                        <p className="text-sm text-text-muted">
                          {testimonial.role} @ {testimonial.company}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Navigation dots */}
          <div className="flex justify-center gap-3 mt-8">
            {testimonials.map((_, index) => (
              <button
                key={index}
                onClick={() => setActiveIndex(index)}
                className={`w-3 h-3 rounded-full transition-all duration-300 ${
                  index === activeIndex
                    ? 'bg-orange w-8'
                    : 'bg-border hover:bg-border-light'
                }`}
                aria-label={`Temoignage ${index + 1}`}
              />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

// ==================== PRICING SECTION ====================

function PricingSection() {
  const { ref, isVisible } = useIntersectionObserver();
  const [isAnnual, setIsAnnual] = useState(true);

  const plans = [
    {
      name: 'Free',
      description: 'Pour demarrer et tester',
      price: { monthly: 0, annual: 0 },
      features: [
        '3 projets actifs',
        '2 collaborateurs',
        'Annotations illimitees',
        'Export PDF basique',
        'Support email',
      ],
      cta: 'Commencer gratuitement',
      highlighted: false,
    },
    {
      name: 'Pro',
      description: 'Pour les freelances serieux',
      price: { monthly: 19, annual: 15 },
      features: [
        'Projets illimites',
        '10 collaborateurs',
        'Annotations illimitees',
        'Export PDF avance',
        'Analytics & rapports',
        'Integrations (Figma, Slack)',
        'Support prioritaire',
      ],
      cta: 'Essai gratuit 14 jours',
      highlighted: true,
    },
    {
      name: 'Team',
      description: 'Pour les agences',
      price: { monthly: 49, annual: 39 },
      features: [
        'Tout du plan Pro',
        'Collaborateurs illimites',
        'Espaces de travail',
        'SSO & securite avancee',
        'API access',
        'Account manager dedie',
        'SLA garanti',
      ],
      cta: 'Contacter les ventes',
      highlighted: false,
    },
  ];

  return (
    <section id="pricing" className="py-24 bg-bg-elevated/30">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div
          ref={ref}
          className={`text-center mb-12 transition-all duration-1000 ${
            isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-10'
          }`}
        >
          <span className="text-caption text-orange mb-4 block">Tarifs</span>
          <h2 className="font-heading text-4xl sm:text-5xl font-medium text-text mb-6">
            Des prix simples et transparents
          </h2>
          <p className="text-body-lg text-text-secondary max-w-2xl mx-auto mb-8">
            Choisissez le plan adapte a vos besoins. Changez a tout moment.
          </p>

          {/* Toggle */}
          <div className="inline-flex items-center gap-4 p-1.5 rounded-full bg-bg-card border border-border">
            <button
              onClick={() => setIsAnnual(false)}
              className={`px-6 py-2 rounded-full text-sm font-medium transition-all ${
                !isAnnual
                  ? 'bg-orange text-black'
                  : 'text-text-secondary hover:text-text'
              }`}
            >
              Mensuel
            </button>
            <button
              onClick={() => setIsAnnual(true)}
              className={`px-6 py-2 rounded-full text-sm font-medium transition-all ${
                isAnnual
                  ? 'bg-orange text-black'
                  : 'text-text-secondary hover:text-text'
              }`}
            >
              Annuel
              <span className="ml-2 text-xs bg-success/20 text-success px-2 py-0.5 rounded-full">
                -20%
              </span>
            </button>
          </div>
        </div>

        {/* Pricing Cards */}
        <div className="grid md:grid-cols-3 gap-8 max-w-6xl mx-auto">
          {plans.map((plan, index) => (
            <div
              key={plan.name}
              className={`relative transition-all duration-700 ${
                isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-10'
              }`}
              style={{ transitionDelay: `${index * 150}ms` }}
            >
              {plan.highlighted && (
                <div className="absolute -top-4 left-1/2 -translate-x-1/2 px-4 py-1 bg-orange rounded-full text-xs font-bold text-black uppercase tracking-wide">
                  Populaire
                </div>
              )}
              <div
                className={`h-full p-8 rounded-2xl border backdrop-blur-xl transition-all duration-300 ${
                  plan.highlighted
                    ? 'bg-bg-card border-orange shadow-orange/20 shadow-2xl scale-105'
                    : 'bg-bg-card/50 border-border hover:border-border-light'
                }`}
              >
                {/* Plan Header */}
                <div className="mb-6">
                  <h3 className="font-heading text-2xl font-medium text-text mb-2">
                    {plan.name}
                  </h3>
                  <p className="text-text-muted">{plan.description}</p>
                </div>

                {/* Price */}
                <div className="mb-6">
                  <div className="flex items-baseline gap-1">
                    <span className="text-5xl font-display font-bold text-text">
                      {isAnnual ? plan.price.annual : plan.price.monthly}
                    </span>
                    <span className="text-xl text-text-muted">EUR</span>
                  </div>
                  <p className="text-sm text-text-muted mt-1">
                    {plan.price.monthly === 0 ? 'Gratuit pour toujours' : 'par mois'}
                  </p>
                </div>

                {/* Features */}
                <ul className="space-y-3 mb-8">
                  {plan.features.map((feature) => (
                    <li key={feature} className="flex items-center gap-3">
                      <svg
                        width="20"
                        height="20"
                        viewBox="0 0 24 24"
                        fill="none"
                        className="text-success flex-shrink-0"
                      >
                        <path
                          d="M20 6L9 17L4 12"
                          stroke="currentColor"
                          strokeWidth="2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                      <span className="text-text-secondary">{feature}</span>
                    </li>
                  ))}
                </ul>

                {/* CTA */}
                <Link
                  href="/auth/register"
                  className={`btn w-full justify-center ${
                    plan.highlighted ? 'btn-primary' : 'btn-secondary'
                  }`}
                >
                  {plan.cta}
                </Link>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

// ==================== FAQ SECTION ====================

function FAQSection() {
  const { ref, isVisible } = useIntersectionObserver();
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  const faqs = [
    {
      question: 'Comment fonctionne la periode d\'essai gratuite ?',
      answer:
        'Vous pouvez utiliser le plan Free indefiniment avec 3 projets actifs. Pour les plans Pro et Team, vous beneficiez de 14 jours d\'essai gratuit sans carte bancaire requise.',
    },
    {
      question: 'Mes clients ont-ils besoin de creer un compte ?',
      answer:
        'Non ! Vos clients peuvent commenter directement via le lien de partage sans creer de compte. Ils peuvent simplement entrer leur nom pour laisser des annotations.',
    },
    {
      question: 'Quels formats de fichiers sont supportes ?',
      answer:
        'Moqup supporte les images (PNG, JPG, WebP), les PDF multi-pages, et les liens Figma. Nous ajoutons regulierement de nouveaux formats selon vos retours.',
    },
    {
      question: 'Puis-je exporter les retours clients ?',
      answer:
        'Absolument ! Vous pouvez exporter tous les commentaires et annotations en PDF professionnel, parfait pour vos archives ou pour presenter a votre equipe.',
    },
    {
      question: 'Que se passe-t-il si je depasse les limites de mon plan ?',
      answer:
        'Nous vous avertirons avant d\'atteindre les limites. Vous pouvez upgrader a tout moment, et vos projets existants ne seront jamais supprimes.',
    },
  ];

  return (
    <section id="faq" className="py-24">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div
          ref={ref}
          className={`text-center mb-12 transition-all duration-1000 ${
            isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-10'
          }`}
        >
          <span className="text-caption text-orange mb-4 block">FAQ</span>
          <h2 className="font-heading text-4xl sm:text-5xl font-medium text-text mb-6">
            Questions frequentes
          </h2>
        </div>

        {/* FAQ Accordion */}
        <div className="space-y-4">
          {faqs.map((faq, index) => (
            <div
              key={index}
              className={`transition-all duration-700 ${
                isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-10'
              }`}
              style={{ transitionDelay: `${index * 100}ms` }}
            >
              <div
                className={`rounded-2xl border transition-all duration-300 ${
                  openIndex === index
                    ? 'bg-bg-card border-orange/50'
                    : 'bg-bg-card/50 border-border hover:border-border-light'
                }`}
              >
                <button
                  onClick={() => setOpenIndex(openIndex === index ? null : index)}
                  className="w-full flex items-center justify-between p-6 text-left"
                >
                  <span className="font-heading text-lg font-medium text-text pr-4">
                    {faq.question}
                  </span>
                  <svg
                    width="24"
                    height="24"
                    viewBox="0 0 24 24"
                    fill="none"
                    className={`text-orange flex-shrink-0 transition-transform duration-300 ${
                      openIndex === index ? 'rotate-180' : ''
                    }`}
                  >
                    <path
                      d="M6 9L12 15L18 9"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </button>
                <div
                  className={`overflow-hidden transition-all duration-300 ${
                    openIndex === index ? 'max-h-96' : 'max-h-0'
                  }`}
                >
                  <p className="px-6 pb-6 text-text-secondary leading-relaxed">
                    {faq.answer}
                  </p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

// ==================== FINAL CTA SECTION ====================

function FinalCTASection() {
  const { ref, isVisible } = useIntersectionObserver();

  return (
    <section className="py-24 relative overflow-hidden">
      {/* Background */}
      <div className="absolute inset-0 bg-gradient-to-br from-orange/10 via-transparent to-orange/5" />
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-orange/10 rounded-full blur-3xl" />

      <div
        ref={ref}
        className={`relative max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center transition-all duration-1000 ${
          isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-10'
        }`}
      >
        {/* Decorative shapes */}
        <div className="absolute -top-10 -left-10 w-20 h-20 border-2 border-orange/20 rounded-xl rotate-12 animate-spin-slow" />
        <div className="absolute -bottom-10 -right-10 w-16 h-16 bg-orange/10 rounded-full animate-float" />

        <h2 className="font-display text-4xl sm:text-5xl lg:text-6xl font-semibold text-text mb-6 leading-tight">
          Pret a transformer
          <br />
          <span className="text-gradient">vos retours clients ?</span>
        </h2>
        <p className="text-xl text-text-secondary mb-10 max-w-2xl mx-auto">
          Rejoignez des centaines de freelances qui ont deja simplifie leur processus de review.
        </p>
        <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
          <Link href="/auth/register" className="btn btn-primary text-lg px-10 py-5">
            Commencer gratuitement
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" className="ml-2">
              <path
                d="M5 12H19M19 12L12 5M19 12L12 19"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </Link>
          <p className="text-sm text-text-muted">
            Pas de carte bancaire requise
          </p>
        </div>
      </div>
    </section>
  );
}

// ==================== FOOTER SECTION ====================

function FooterSection() {
  const [email, setEmail] = useState('');

  const footerLinks = {
    Produit: ['Fonctionnalites', 'Tarifs', 'Integrations', 'Changelog', 'Roadmap'],
    Ressources: ['Documentation', 'Blog', 'Tutoriels', 'API', 'Status'],
    Entreprise: ['A propos', 'Carrières', 'Contact', 'Presse', 'Partenaires'],
    Legal: ['Confidentialite', 'CGU', 'Cookies', 'Mentions legales'],
  };

  const socialLinks = [
    {
      name: 'Twitter',
      icon: (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
          <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
        </svg>
      ),
    },
    {
      name: 'LinkedIn',
      icon: (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
          <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z" />
        </svg>
      ),
    },
    {
      name: 'GitHub',
      icon: (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
          <path d="M12 0c-6.626 0-12 5.373-12 12 0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23.957-.266 1.983-.399 3.003-.404 1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576 4.765-1.589 8.199-6.086 8.199-11.386 0-6.627-5.373-12-12-12z" />
        </svg>
      ),
    },
    {
      name: 'Dribbble',
      icon: (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
          <path d="M12 24C5.385 24 0 18.615 0 12S5.385 0 12 0s12 5.385 12 12-5.385 12-12 12zm10.12-10.358c-.35-.11-3.17-.953-6.384-.438 1.34 3.684 1.887 6.684 1.992 7.308 2.3-1.555 3.936-4.02 4.395-6.87zm-6.115 7.808c-.153-.9-.75-4.032-2.19-7.77l-.066.02c-5.79 2.015-7.86 6.025-8.04 6.4 1.73 1.358 3.92 2.166 6.29 2.166 1.42 0 2.77-.29 4-.814zm-11.62-2.58c.232-.4 3.045-5.055 8.332-6.765.135-.045.27-.084.405-.12-.26-.585-.54-1.167-.832-1.74C7.17 11.775 2.206 11.71 1.756 11.7l-.004.312c0 2.633.998 5.037 2.634 6.855zm-2.42-8.955c.46.008 4.683.026 9.477-1.248-1.698-3.018-3.53-5.558-3.8-5.928-2.868 1.35-5.01 3.99-5.676 7.17zM9.6 2.052c.282.38 2.145 2.914 3.822 6 3.645-1.365 5.19-3.44 5.373-3.702-1.81-1.61-4.19-2.586-6.795-2.586-.825 0-1.63.1-2.4.285zm10.335 3.483c-.218.29-1.935 2.493-5.724 4.04.24.49.47.985.68 1.486.08.18.15.36.22.53 3.41-.43 6.8.26 7.14.33-.02-2.42-.88-4.64-2.31-6.38z" />
        </svg>
      ),
    },
  ];

  return (
    <footer className="bg-bg-elevated border-t border-border">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="grid grid-cols-2 md:grid-cols-6 gap-8 mb-12">
          {/* Brand Column */}
          <div className="col-span-2">
            <Link href="/" className="flex items-center gap-3 mb-6">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-orange to-orange-light flex items-center justify-center shadow-orange">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" className="text-black">
                  <path d="M12 2L2 7L12 12L22 7L12 2Z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                  <path d="M2 17L12 22L22 17" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                  <path d="M2 12L12 17L22 12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
              </div>
              <span className="font-display text-2xl font-semibold text-text tracking-wide">
                Moqup
              </span>
            </Link>
            <p className="text-text-secondary mb-6 max-w-xs">
              La plateforme de review creative pour freelances et agences.
            </p>

            {/* Newsletter */}
            <div className="space-y-3">
              <p className="text-sm font-medium text-text">Newsletter</p>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  setEmail('');
                }}
                className="flex gap-2"
              >
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="votre@email.com"
                  className="input py-3 px-4 text-sm flex-1"
                />
                <button type="submit" className="btn btn-primary py-3 px-4">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
                    <path d="M22 2L11 13" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                    <path d="M22 2L15 22L11 13L2 9L22 2Z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                  </svg>
                </button>
              </form>
            </div>
          </div>

          {/* Links Columns */}
          {Object.entries(footerLinks).map(([category, links]) => (
            <div key={category}>
              <h4 className="font-medium text-text mb-4">{category}</h4>
              <ul className="space-y-3">
                {links.map((link) => (
                  <li key={link}>
                    <Link
                      href="#"
                      className="text-text-secondary hover:text-orange transition-colors text-sm"
                    >
                      {link}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        {/* Bottom Bar */}
        <div className="pt-8 border-t border-border flex flex-col md:flex-row items-center justify-between gap-4">
          <p className="text-sm text-text-muted">
            2024 Moqup. Tous droits reserves.
          </p>

          {/* Social Links */}
          <div className="flex items-center gap-4">
            {socialLinks.map((social) => (
              <Link
                key={social.name}
                href="#"
                className="w-10 h-10 rounded-full bg-bg-subtle flex items-center justify-center text-text-muted hover:text-orange hover:bg-orange/10 transition-all"
                aria-label={social.name}
              >
                {social.icon}
              </Link>
            ))}
          </div>
        </div>
      </div>
    </footer>
  );
}

// ==================== MAIN PAGE ====================

export default function MarketingPage() {
  return (
    <>
      <HeroSection />
      <LogosSection />
      <FeaturesSection />
      <HowItWorksSection />
      <TestimonialsSection />
      <PricingSection />
      <FAQSection />
      <FinalCTASection />
      <FooterSection />

      {/* Custom CSS for animations */}
      <style jsx global>{`
        @keyframes spin-slow {
          from {
            transform: rotate(0deg);
          }
          to {
            transform: rotate(360deg);
          }
        }

        @keyframes float {
          0%, 100% {
            transform: translateY(0);
          }
          50% {
            transform: translateY(-10px);
          }
        }

        @keyframes float-delayed {
          0%, 100% {
            transform: translateY(0);
          }
          50% {
            transform: translateY(-15px);
          }
        }

        @keyframes cursor-move {
          0%, 100% {
            transform: translate(0, 0);
          }
          25% {
            transform: translate(20px, 10px);
          }
          50% {
            transform: translate(-10px, 20px);
          }
          75% {
            transform: translate(15px, -5px);
          }
        }

        .animate-spin-slow {
          animation: spin-slow 20s linear infinite;
        }

        .animate-float {
          animation: float 3s ease-in-out infinite;
        }

        .animate-float-delayed {
          animation: float-delayed 4s ease-in-out infinite;
          animation-delay: 1s;
        }

        .animate-cursor-move {
          animation: cursor-move 8s ease-in-out infinite;
        }
      `}</style>
    </>
  );
}
