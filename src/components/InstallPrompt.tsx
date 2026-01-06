'use client';

import { useState, useEffect } from 'react';
import { usePWA } from './PWAProvider';
import { promptInstall, isStandalone } from '@/lib/pwa';

interface InstallPromptProps {
  variant?: 'banner' | 'button' | 'card';
  onDismiss?: () => void;
  className?: string;
}

export function InstallPrompt({ variant = 'banner', onDismiss, className = '' }: InstallPromptProps) {
  const { isInstallable } = usePWA();
  const [isDismissed, setIsDismissed] = useState(false);
  const [isInstalling, setIsInstalling] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const [isIOS, setIsIOS] = useState(false);

  useEffect(() => {
    // Check if mobile
    const checkMobile = () => {
      setIsMobile(window.innerWidth <= 768);
    };

    // Check if iOS
    const checkIOS = () => {
      const isIOSDevice = /iPad|iPhone|iPod/.test(navigator.userAgent) && !(window as Window & { MSStream?: unknown }).MSStream;
      setIsIOS(isIOSDevice);
    };

    checkMobile();
    checkIOS();
    window.addEventListener('resize', checkMobile);

    // Check if already dismissed in this session
    const dismissed = sessionStorage.getItem('install-prompt-dismissed');
    if (dismissed) {
      setIsDismissed(true);
    }

    return () => {
      window.removeEventListener('resize', checkMobile);
    };
  }, []);

  const handleInstall = async () => {
    setIsInstalling(true);
    const installed = await promptInstall();
    setIsInstalling(false);

    if (installed) {
      setIsDismissed(true);
    }
  };

  const handleDismiss = () => {
    setIsDismissed(true);
    sessionStorage.setItem('install-prompt-dismissed', 'true');
    onDismiss?.();
  };

  // Don't show if already installed or dismissed
  if (isStandalone() || isDismissed) {
    return null;
  }

  // Show iOS instructions if on iOS (since beforeinstallprompt doesn't work on iOS)
  if (isIOS && variant === 'banner') {
    return (
      <div className={`fixed bottom-0 left-0 right-0 bg-neutral-900 border-t border-neutral-800 p-4 z-50 ${className}`}>
        <div className="max-w-lg mx-auto flex items-start gap-3">
          <div className="w-12 h-12 bg-violet-600 rounded-xl flex items-center justify-center flex-shrink-0">
            <svg className="w-6 h-6 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 18h.01M8 21h8a2 2 0 002-2V5a2 2 0 00-2-2H8a2 2 0 00-2 2v14a2 2 0 002 2z" />
            </svg>
          </div>
          <div className="flex-1 min-w-0">
            <h3 className="text-white font-medium text-sm">Installer Moqup</h3>
            <p className="text-neutral-400 text-xs mt-1">
              Appuyez sur{' '}
              <svg className="w-4 h-4 inline-block text-violet-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.368 2.684 3 3 0 00-5.368-2.684z" />
              </svg>
              {' '}puis "Sur l&apos;ecran d&apos;accueil"
            </p>
          </div>
          <button
            onClick={handleDismiss}
            className="text-neutral-500 hover:text-neutral-300 p-1"
            aria-label="Fermer"
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
      </div>
    );
  }

  // Don't show standard prompt if not installable (except iOS which was handled above)
  if (!isInstallable && !isIOS) {
    return null;
  }

  // Banner variant (mobile)
  if (variant === 'banner' && isMobile) {
    return (
      <div className={`fixed bottom-0 left-0 right-0 bg-neutral-900 border-t border-neutral-800 p-4 z-50 safe-area-pb ${className}`}>
        <div className="max-w-lg mx-auto flex items-center gap-3">
          <div className="w-12 h-12 bg-violet-600 rounded-xl flex items-center justify-center flex-shrink-0">
            <svg className="w-6 h-6 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
            </svg>
          </div>
          <div className="flex-1 min-w-0">
            <h3 className="text-white font-medium text-sm">Installer Moqup</h3>
            <p className="text-neutral-400 text-xs">Acces rapide depuis votre ecran d&apos;accueil</p>
          </div>
          <button
            onClick={handleInstall}
            disabled={isInstalling}
            className="px-4 py-2 bg-violet-600 hover:bg-violet-700 disabled:bg-violet-800 text-white text-sm font-medium rounded-lg transition-colors"
          >
            {isInstalling ? 'Installation...' : 'Installer'}
          </button>
          <button
            onClick={handleDismiss}
            className="text-neutral-500 hover:text-neutral-300 p-1"
            aria-label="Fermer"
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
      </div>
    );
  }

  // Button variant (for settings page)
  if (variant === 'button') {
    return (
      <button
        onClick={handleInstall}
        disabled={isInstalling || !isInstallable}
        className={`flex items-center gap-2 px-4 py-2 bg-violet-600 hover:bg-violet-700 disabled:bg-neutral-700 disabled:text-neutral-400 text-white text-sm font-medium rounded-lg transition-colors ${className}`}
      >
        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
        </svg>
        {isInstalling ? 'Installation...' : 'Installer l\'application'}
      </button>
    );
  }

  // Card variant (for onboarding or settings)
  if (variant === 'card') {
    return (
      <div className={`bg-neutral-900 rounded-xl p-6 ${className}`}>
        <div className="flex items-start gap-4">
          <div className="w-14 h-14 bg-gradient-to-br from-violet-500 to-violet-700 rounded-2xl flex items-center justify-center flex-shrink-0">
            <svg className="w-7 h-7 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 18h.01M8 21h8a2 2 0 002-2V5a2 2 0 00-2-2H8a2 2 0 00-2 2v14a2 2 0 002 2z" />
            </svg>
          </div>
          <div className="flex-1">
            <h3 className="text-white font-semibold text-lg">Installer Moqup</h3>
            <p className="text-neutral-400 text-sm mt-1">
              Installez Moqup sur votre appareil pour un acces rapide et une meilleure experience.
            </p>
            <ul className="mt-3 space-y-2">
              <li className="flex items-center gap-2 text-sm text-neutral-300">
                <svg className="w-4 h-4 text-green-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
                Acces rapide depuis l&apos;ecran d&apos;accueil
              </li>
              <li className="flex items-center gap-2 text-sm text-neutral-300">
                <svg className="w-4 h-4 text-green-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
                Fonctionne meme hors ligne
              </li>
              <li className="flex items-center gap-2 text-sm text-neutral-300">
                <svg className="w-4 h-4 text-green-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
                Notifications push pour les mises a jour
              </li>
            </ul>
            <div className="mt-4 flex gap-3">
              <button
                onClick={handleInstall}
                disabled={isInstalling || !isInstallable}
                className="px-4 py-2 bg-violet-600 hover:bg-violet-700 disabled:bg-neutral-700 disabled:text-neutral-400 text-white text-sm font-medium rounded-lg transition-colors"
              >
                {isInstalling ? 'Installation...' : 'Installer'}
              </button>
              <button
                onClick={handleDismiss}
                className="px-4 py-2 text-neutral-400 hover:text-white text-sm font-medium transition-colors"
              >
                Plus tard
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return null;
}

// Settings button for install (always visible, shows status)
export function InstallAppButton({ className = '' }: { className?: string }) {
  const { isInstallable, isStandalone } = usePWA();
  const [isInstalling, setIsInstalling] = useState(false);

  const handleInstall = async () => {
    setIsInstalling(true);
    await promptInstall();
    setIsInstalling(false);
  };

  if (isStandalone) {
    return (
      <div className={`flex items-center gap-3 px-4 py-3 bg-green-500/10 text-green-400 rounded-lg ${className}`}>
        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
        </svg>
        <span className="text-sm font-medium">Application installee</span>
      </div>
    );
  }

  return (
    <button
      onClick={handleInstall}
      disabled={isInstalling || !isInstallable}
      className={`flex items-center gap-3 px-4 py-3 bg-neutral-800 hover:bg-neutral-700 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-lg transition-colors w-full ${className}`}
    >
      <svg className="w-5 h-5 text-violet-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
      </svg>
      <div className="flex-1 text-left">
        <div className="text-sm font-medium">Installer l&apos;application</div>
        <div className="text-xs text-neutral-400">
          {isInstallable ? 'Disponible' : 'Non disponible sur ce navigateur'}
        </div>
      </div>
    </button>
  );
}
