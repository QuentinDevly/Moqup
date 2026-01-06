'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { ThemeToggle } from '@/components/ThemeToggle';

export default function MarketingLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [scrolled, setScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 20);
    };

    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  return (
    <div className="min-h-screen bg-bg">
      {/* Navbar */}
      <nav
        className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
          scrolled
            ? 'bg-bg/95 backdrop-blur-xl border-b border-border shadow-lg'
            : 'bg-transparent'
        }`}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-20">
            {/* Logo */}
            <Link href="/" className="flex items-center gap-3 group">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-orange to-orange-light flex items-center justify-center shadow-orange transition-transform group-hover:scale-105">
                <svg
                  width="24"
                  height="24"
                  viewBox="0 0 24 24"
                  fill="none"
                  className="text-black"
                >
                  <path
                    d="M12 2L2 7L12 12L22 7L12 2Z"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <path
                    d="M2 17L12 22L22 17"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <path
                    d="M2 12L12 17L22 12"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </div>
              <span className="font-display text-2xl font-semibold text-text tracking-wide">
                Moqup
              </span>
            </Link>

            {/* Desktop Navigation */}
            <div className="hidden md:flex items-center gap-8">
              <Link
                href="#features"
                className="text-text-secondary hover:text-orange transition-colors font-medium"
              >
                Fonctionnalites
              </Link>
              <Link
                href="#pricing"
                className="text-text-secondary hover:text-orange transition-colors font-medium"
              >
                Tarifs
              </Link>
              <Link
                href="#testimonials"
                className="text-text-secondary hover:text-orange transition-colors font-medium"
              >
                Temoignages
              </Link>
              <Link
                href="#faq"
                className="text-text-secondary hover:text-orange transition-colors font-medium"
              >
                FAQ
              </Link>
            </div>

            {/* CTA Buttons */}
            <div className="hidden md:flex items-center gap-4">
              <ThemeToggle />
              <Link href="/auth/login" className="btn btn-ghost">
                Connexion
              </Link>
              <Link href="/auth/register" className="btn btn-primary">
                Commencer gratuitement
              </Link>
            </div>

            {/* Mobile Menu Button */}
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="md:hidden p-2 text-text-secondary hover:text-orange transition-colors"
              aria-label="Menu"
            >
              {mobileMenuOpen ? (
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
                  <path
                    d="M18 6L6 18M6 6L18 18"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              ) : (
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
                  <path
                    d="M3 12H21M3 6H21M3 18H21"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              )}
            </button>
          </div>
        </div>

        {/* Mobile Menu */}
        <div
          className={`md:hidden transition-all duration-300 overflow-hidden ${
            mobileMenuOpen ? 'max-h-96 opacity-100' : 'max-h-0 opacity-0'
          }`}
        >
          <div className="px-4 py-6 bg-bg-elevated border-t border-border space-y-4">
            <Link
              href="#features"
              className="block text-text-secondary hover:text-orange transition-colors font-medium py-2"
              onClick={() => setMobileMenuOpen(false)}
            >
              Fonctionnalites
            </Link>
            <Link
              href="#pricing"
              className="block text-text-secondary hover:text-orange transition-colors font-medium py-2"
              onClick={() => setMobileMenuOpen(false)}
            >
              Tarifs
            </Link>
            <Link
              href="#testimonials"
              className="block text-text-secondary hover:text-orange transition-colors font-medium py-2"
              onClick={() => setMobileMenuOpen(false)}
            >
              Temoignages
            </Link>
            <Link
              href="#faq"
              className="block text-text-secondary hover:text-orange transition-colors font-medium py-2"
              onClick={() => setMobileMenuOpen(false)}
            >
              FAQ
            </Link>
            <div className="pt-4 border-t border-border space-y-3">
              <div className="flex items-center justify-between py-2">
                <span className="text-text-secondary font-medium">Theme</span>
                <ThemeToggle />
              </div>
              <Link
                href="/auth/login"
                className="block btn btn-secondary text-center"
              >
                Connexion
              </Link>
              <Link
                href="/auth/register"
                className="block btn btn-primary text-center"
              >
                Commencer gratuitement
              </Link>
            </div>
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <main>{children}</main>
    </div>
  );
}
