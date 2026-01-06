"use client";

import { useState } from "react";
import Link from "next/link";

interface WelcomeModalProps {
  onClose: () => void;
  onStartTour: () => void;
  onCreateProject: () => void;
  onExploreDemo: () => void;
}

interface Slide {
  title: string;
  description: string;
  icon: React.ReactNode;
}

const slides: Slide[] = [
  {
    title: "Bienvenue sur Moqup!",
    description: "L'outil de review pour freelances creatifs. Partagez vos maquettes, recevez des annotations precises, livrez plus vite.",
    icon: (
      <svg width="48" height="48" viewBox="0 0 48 48" fill="none">
        <circle cx="24" cy="24" r="20" stroke="var(--orange)" strokeWidth="2.5"/>
        <path d="M24 14v10l6 6" stroke="var(--orange)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/>
        <circle cx="24" cy="24" r="3" fill="var(--orange)"/>
      </svg>
    ),
  },
  {
    title: "Creez des projets",
    description: "Organisez votre travail par projet. Chaque projet contient vos fichiers (images, videos, PDFs) et les retours clients associes.",
    icon: (
      <svg width="48" height="48" viewBox="0 0 48 48" fill="none">
        <rect x="6" y="10" width="36" height="28" rx="3" stroke="var(--orange)" strokeWidth="2.5"/>
        <path d="M6 18h36" stroke="var(--orange)" strokeWidth="2.5"/>
        <path d="M24 24v8M20 28h8" stroke="var(--orange)" strokeWidth="2.5" strokeLinecap="round"/>
      </svg>
    ),
  },
  {
    title: "Collectez les retours",
    description: "Vos clients annotent directement sur vos creations. Fini les echanges d'emails interminables, tout est centralise!",
    icon: (
      <svg width="48" height="48" viewBox="0 0 48 48" fill="none">
        <path d="M8 36V12a4 4 0 014-4h24a4 4 0 014 4v16a4 4 0 01-4 4H16l-8 8V36z" stroke="var(--orange)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/>
        <circle cx="18" cy="20" r="2" fill="var(--orange)"/>
        <circle cx="24" cy="20" r="2" fill="var(--orange)"/>
        <circle cx="30" cy="20" r="2" fill="var(--orange)"/>
      </svg>
    ),
  },
];

export default function WelcomeModal({
  onClose,
  onStartTour,
  onCreateProject,
  onExploreDemo,
}: WelcomeModalProps) {
  const [currentSlide, setCurrentSlide] = useState(0);

  const isLastSlide = currentSlide === slides.length - 1;
  const slide = slides[currentSlide];

  const handleNext = () => {
    if (isLastSlide) {
      return;
    }
    setCurrentSlide(prev => prev + 1);
  };

  const handlePrev = () => {
    if (currentSlide > 0) {
      setCurrentSlide(prev => prev - 1);
    }
  };

  const handleCreateProject = () => {
    onClose();
    onCreateProject();
  };

  const handleExploreDemo = () => {
    onClose();
    onExploreDemo();
  };

  const handleStartTour = () => {
    onClose();
    onStartTour();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" />

      {/* Modal */}
      <div className="relative w-full max-w-lg bg-bg-card border border-border rounded-2xl shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-300">
        {/* Close button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 z-10 p-2 text-text-muted hover:text-text hover:bg-bg-subtle rounded-lg transition-colors"
        >
          <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5">
            <path d="M15 5L5 15M5 5l10 10" strokeLinecap="round" />
          </svg>
        </button>

        {/* Glow effect */}
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-64 h-64 bg-orange/20 rounded-full blur-[100px] pointer-events-none" />

        {/* Content */}
        <div className="relative p-8 text-center">
          {/* Icon */}
          <div className="w-24 h-24 mx-auto mb-6 rounded-2xl bg-orange-muted flex items-center justify-center shadow-[0_8px_30px_rgba(255,102,0,0.2)]">
            {slide.icon}
          </div>

          {/* Title */}
          <h2 className="text-2xl font-bold mb-3">{slide.title}</h2>

          {/* Description */}
          <p className="text-text-secondary leading-relaxed max-w-sm mx-auto">
            {slide.description}
          </p>
        </div>

        {/* Slide indicators */}
        <div className="flex justify-center gap-2 pb-6">
          {slides.map((_, index) => (
            <button
              key={index}
              onClick={() => setCurrentSlide(index)}
              className={`w-2 h-2 rounded-full transition-all ${
                index === currentSlide
                  ? "bg-orange w-6"
                  : "bg-border hover:bg-border-light"
              }`}
            />
          ))}
        </div>

        {/* Actions */}
        <div className="border-t border-border p-6 bg-bg-subtle/50">
          {isLastSlide ? (
            <div className="space-y-3">
              <div className="flex gap-3">
                <button
                  onClick={handleExploreDemo}
                  className="btn btn-secondary flex-1"
                >
                  <svg width="16" height="16" viewBox="0 0 16 16" fill="none" className="mr-1.5">
                    <circle cx="8" cy="8" r="5.5" stroke="currentColor" strokeWidth="1.5"/>
                    <path d="M8 5v3l2 2" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
                  </svg>
                  Explorer la demo
                </button>
                <button
                  onClick={handleCreateProject}
                  className="btn btn-primary flex-1"
                >
                  <svg width="16" height="16" viewBox="0 0 16 16" fill="none" className="mr-1.5">
                    <path d="M8 3v10M3 8h10" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
                  </svg>
                  Creer mon premier projet
                </button>
              </div>
              <button
                onClick={handleStartTour}
                className="w-full text-center text-sm text-text-secondary hover:text-orange transition-colors py-2"
              >
                Ou faire le tour guide
              </button>
            </div>
          ) : (
            <div className="flex gap-3">
              {currentSlide > 0 && (
                <button onClick={handlePrev} className="btn btn-secondary">
                  <svg width="16" height="16" viewBox="0 0 16 16" fill="none" className="mr-1">
                    <path d="M10 12L6 8l4-4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                  </svg>
                  Precedent
                </button>
              )}
              <button onClick={handleNext} className="btn btn-primary flex-1">
                Suivant
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none" className="ml-1">
                  <path d="M6 4l4 4-4 4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
              </button>
            </div>
          )}
        </div>

        {/* Skip link */}
        <div className="text-center pb-4">
          <button
            onClick={onClose}
            className="text-xs text-text-muted hover:text-text-secondary transition-colors"
          >
            Passer l'introduction
          </button>
        </div>
      </div>
    </div>
  );
}
