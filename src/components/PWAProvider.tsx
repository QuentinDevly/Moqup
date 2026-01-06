'use client';

import { useEffect, useState, createContext, useContext, ReactNode, useCallback } from 'react';
import {
  registerServiceWorker,
  setupInstallPrompt,
  setupNetworkListeners,
  isOnline as checkOnline,
  isStandalone,
} from '@/lib/pwa';

interface PWAContextType {
  isOnline: boolean;
  isStandalone: boolean;
  isInstallable: boolean;
  isUpdateAvailable: boolean;
  swRegistration: ServiceWorkerRegistration | null;
}

const PWAContext = createContext<PWAContextType>({
  isOnline: true,
  isStandalone: false,
  isInstallable: false,
  isUpdateAvailable: false,
  swRegistration: null,
});

export function usePWA() {
  return useContext(PWAContext);
}

interface PWAProviderProps {
  children: ReactNode;
}

export function PWAProvider({ children }: PWAProviderProps) {
  const [isOnline, setIsOnline] = useState(true);
  const [isPWAStandalone, setIsPWAStandalone] = useState(false);
  const [isInstallable, setIsInstallable] = useState(false);
  const [isUpdateAvailable, setIsUpdateAvailable] = useState(false);
  const [swRegistration, setSwRegistration] = useState<ServiceWorkerRegistration | null>(null);

  // Initialize PWA features
  useEffect(() => {
    // Check initial online status
    setIsOnline(checkOnline());

    // Check if running as standalone PWA
    setIsPWAStandalone(isStandalone());

    // Setup install prompt
    setupInstallPrompt();

    // Register service worker
    registerServiceWorker().then((registration) => {
      if (registration) {
        setSwRegistration(registration);
      }
    });

    // Setup network listeners
    const cleanup = setupNetworkListeners(
      () => setIsOnline(true),
      () => setIsOnline(false)
    );

    // Listen for install available event
    const handleInstallAvailable = () => setIsInstallable(true);
    window.addEventListener('pwa-install-available', handleInstallAvailable);

    // Listen for app installed event
    const handleInstalled = () => setIsInstallable(false);
    window.addEventListener('pwa-installed', handleInstalled);

    // Listen for service worker update available
    const handleUpdateAvailable = () => setIsUpdateAvailable(true);
    window.addEventListener('sw-update-available', handleUpdateAvailable);

    return () => {
      cleanup();
      window.removeEventListener('pwa-install-available', handleInstallAvailable);
      window.removeEventListener('pwa-installed', handleInstalled);
      window.removeEventListener('sw-update-available', handleUpdateAvailable);
    };
  }, []);

  return (
    <PWAContext.Provider
      value={{
        isOnline,
        isStandalone: isPWAStandalone,
        isInstallable,
        isUpdateAvailable,
        swRegistration,
      }}
    >
      {children}
    </PWAContext.Provider>
  );
}
