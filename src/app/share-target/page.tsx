'use client';

import { useEffect, useState, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';

function ShareTargetContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const [sharedData, setSharedData] = useState<{
    title?: string;
    text?: string;
    url?: string;
    files?: File[];
  }>({});
  const [isLoading, setIsLoading] = useState(true);
  const [isUploading, setIsUploading] = useState(false);

  useEffect(() => {
    // Get shared data from URL params (for GET requests)
    const title = searchParams.get('title') || undefined;
    const text = searchParams.get('text') || undefined;
    const url = searchParams.get('url') || undefined;

    setSharedData({ title, text, url });
    setIsLoading(false);
  }, [searchParams]);

  const handleUpload = async () => {
    setIsUploading(true);

    try {
      // Here you would upload the shared content to your server
      // For now, redirect to dashboard with the shared data
      const params = new URLSearchParams();
      if (sharedData.title) params.set('title', sharedData.title);
      if (sharedData.text) params.set('text', sharedData.text);
      if (sharedData.url) params.set('url', sharedData.url);

      router.push(`/dashboard/new?${params.toString()}`);
    } catch (error) {
      console.error('Upload error:', error);
      setIsUploading(false);
    }
  };

  const handleCancel = () => {
    router.push('/dashboard');
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#0a0a0a] flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-violet-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0a0a0a] flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-neutral-900 rounded-2xl p-6">
        <div className="text-center mb-6">
          <div className="w-16 h-16 bg-violet-600 rounded-2xl flex items-center justify-center mx-auto mb-4">
            <svg
              className="w-8 h-8 text-white"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.368 2.684 3 3 0 00-5.368-2.684z"
              />
            </svg>
          </div>
          <h1 className="text-xl font-semibold text-white">Partager vers Moqup</h1>
          <p className="text-neutral-400 text-sm mt-1">
            Ajoutez ce contenu a un projet
          </p>
        </div>

        {/* Shared content preview */}
        <div className="bg-neutral-800 rounded-xl p-4 mb-6">
          {sharedData.title && (
            <div className="mb-3">
              <label className="text-xs text-neutral-500 uppercase tracking-wide">
                Titre
              </label>
              <p className="text-white text-sm mt-1">{sharedData.title}</p>
            </div>
          )}

          {sharedData.text && (
            <div className="mb-3">
              <label className="text-xs text-neutral-500 uppercase tracking-wide">
                Texte
              </label>
              <p className="text-neutral-300 text-sm mt-1 line-clamp-3">
                {sharedData.text}
              </p>
            </div>
          )}

          {sharedData.url && (
            <div>
              <label className="text-xs text-neutral-500 uppercase tracking-wide">
                URL
              </label>
              <a
                href={sharedData.url}
                target="_blank"
                rel="noopener noreferrer"
                className="text-violet-400 text-sm mt-1 hover:underline break-all block"
              >
                {sharedData.url}
              </a>
            </div>
          )}

          {sharedData.files && sharedData.files.length > 0 && (
            <div>
              <label className="text-xs text-neutral-500 uppercase tracking-wide">
                Fichiers
              </label>
              <div className="mt-2 space-y-2">
                {sharedData.files.map((file, index) => (
                  <div
                    key={index}
                    className="flex items-center gap-2 text-neutral-300 text-sm"
                  >
                    <svg
                      className="w-4 h-4 text-neutral-500"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                      />
                    </svg>
                    {file.name}
                  </div>
                ))}
              </div>
            </div>
          )}

          {!sharedData.title &&
            !sharedData.text &&
            !sharedData.url &&
            (!sharedData.files || sharedData.files.length === 0) && (
              <p className="text-neutral-500 text-sm text-center">
                Aucun contenu partage
              </p>
            )}
        </div>

        {/* Actions */}
        <div className="space-y-3">
          <button
            onClick={handleUpload}
            disabled={isUploading}
            className="w-full py-3 px-4 bg-violet-600 hover:bg-violet-700 disabled:bg-violet-800 text-white rounded-lg font-medium transition-colors flex items-center justify-center gap-2"
          >
            {isUploading ? (
              <>
                <svg
                  className="w-5 h-5 animate-spin"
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
                Ajout en cours...
              </>
            ) : (
              <>
                <svg
                  className="w-5 h-5"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M12 4v16m8-8H4"
                  />
                </svg>
                Ajouter a un projet
              </>
            )}
          </button>

          <button
            onClick={handleCancel}
            className="w-full py-3 px-4 bg-neutral-800 hover:bg-neutral-700 text-white rounded-lg font-medium transition-colors"
          >
            Annuler
          </button>
        </div>
      </div>
    </div>
  );
}

export default function ShareTargetPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#0a0a0a] flex items-center justify-center">
          <div className="w-8 h-8 border-2 border-violet-500 border-t-transparent rounded-full animate-spin" />
        </div>
      }
    >
      <ShareTargetContent />
    </Suspense>
  );
}
