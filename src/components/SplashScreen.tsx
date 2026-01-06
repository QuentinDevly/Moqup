'use client';

import { useEffect, useState } from 'react';
import { isStandalone } from '@/lib/pwa';

interface SplashScreenProps {
  minDuration?: number; // Minimum display time in ms
  onComplete?: () => void;
}

export function SplashScreen({ minDuration = 2000, onComplete }: SplashScreenProps) {
  const [isVisible, setIsVisible] = useState(true);
  const [isAnimating, setIsAnimating] = useState(true);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    // Only show splash on standalone PWA
    if (!isStandalone()) {
      setIsVisible(false);
      onComplete?.();
      return;
    }

    // Animate progress
    const progressInterval = setInterval(() => {
      setProgress((prev) => {
        if (prev >= 100) {
          clearInterval(progressInterval);
          return 100;
        }
        return prev + 2;
      });
    }, minDuration / 50);

    // Minimum display time
    const timer = setTimeout(() => {
      setIsAnimating(false);
      setTimeout(() => {
        setIsVisible(false);
        onComplete?.();
      }, 500); // Fade out duration
    }, minDuration);

    return () => {
      clearTimeout(timer);
      clearInterval(progressInterval);
    };
  }, [minDuration, onComplete]);

  if (!isVisible) return null;

  return (
    <div
      className={`fixed inset-0 z-[9999] bg-[#0a0a0a] flex flex-col items-center justify-center transition-opacity duration-500 ${
        isAnimating ? 'opacity-100' : 'opacity-0'
      }`}
    >
      {/* Logo animation */}
      <div className="relative mb-8">
        {/* Glow effect */}
        <div className="absolute inset-0 blur-3xl opacity-30">
          <div className="w-32 h-32 bg-violet-500 rounded-full animate-pulse" />
        </div>

        {/* Logo */}
        <div className="relative w-24 h-24 bg-gradient-to-br from-violet-500 to-violet-700 rounded-3xl flex items-center justify-center animate-bounce-subtle">
          <svg
            className="w-14 h-14 text-white"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={1.5}
              d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
            />
          </svg>
        </div>

        {/* Ring animation */}
        <div className="absolute -inset-4">
          <div className="w-full h-full border-2 border-violet-500/30 rounded-[2rem] animate-ping-slow" />
        </div>
      </div>

      {/* App name */}
      <h1 className="text-3xl font-bold text-white mb-2 animate-fade-in">
        Moqup
      </h1>

      {/* Tagline */}
      <p className="text-neutral-400 text-sm mb-8 animate-fade-in-delay">
        Les retours clients, simplifies
      </p>

      {/* Loading indicator */}
      <div className="w-48 h-1 bg-neutral-800 rounded-full overflow-hidden">
        <div
          className="h-full bg-gradient-to-r from-violet-500 to-violet-600 rounded-full transition-all duration-100"
          style={{ width: `${progress}%` }}
        />
      </div>

      {/* Loading text */}
      <p className="text-neutral-500 text-xs mt-4 animate-pulse">
        Chargement...
      </p>

      {/* Version */}
      <div className="absolute bottom-8 text-neutral-600 text-xs">
        Version 1.0.0
      </div>

      {/* Custom animations */}
      <style jsx>{`
        @keyframes bounce-subtle {
          0%, 100% {
            transform: translateY(0);
          }
          50% {
            transform: translateY(-10px);
          }
        }

        @keyframes ping-slow {
          0% {
            transform: scale(1);
            opacity: 1;
          }
          100% {
            transform: scale(1.3);
            opacity: 0;
          }
        }

        @keyframes fade-in {
          from {
            opacity: 0;
            transform: translateY(10px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        .animate-bounce-subtle {
          animation: bounce-subtle 2s ease-in-out infinite;
        }

        .animate-ping-slow {
          animation: ping-slow 2s cubic-bezier(0, 0, 0.2, 1) infinite;
        }

        .animate-fade-in {
          animation: fade-in 0.5s ease-out forwards;
        }

        .animate-fade-in-delay {
          animation: fade-in 0.5s ease-out 0.2s forwards;
          opacity: 0;
        }
      `}</style>
    </div>
  );
}

// Lightweight splash for non-PWA loading states
export function LoadingScreen({ message = 'Chargement...' }: { message?: string }) {
  return (
    <div className="fixed inset-0 z-50 bg-[#0a0a0a] flex flex-col items-center justify-center">
      <div className="relative">
        {/* Spinner */}
        <svg
          className="w-12 h-12 text-violet-500 animate-spin"
          fill="none"
          viewBox="0 0 24 24"
        >
          <circle
            className="opacity-25"
            cx="12"
            cy="12"
            r="10"
            stroke="currentColor"
            strokeWidth="4"
          />
          <path
            className="opacity-75"
            fill="currentColor"
            d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
          />
        </svg>
      </div>
      <p className="text-neutral-400 text-sm mt-4">{message}</p>
    </div>
  );
}

// Skeleton loader for content
export function ContentSkeleton({ className = '' }: { className?: string }) {
  return (
    <div className={`animate-pulse ${className}`}>
      <div className="h-4 bg-neutral-800 rounded w-3/4 mb-4" />
      <div className="h-4 bg-neutral-800 rounded w-1/2 mb-4" />
      <div className="h-32 bg-neutral-800 rounded mb-4" />
      <div className="h-4 bg-neutral-800 rounded w-5/6 mb-2" />
      <div className="h-4 bg-neutral-800 rounded w-4/6" />
    </div>
  );
}
