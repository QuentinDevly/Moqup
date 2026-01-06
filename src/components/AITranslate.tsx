"use client";

import { useState, useCallback, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useAITranslate } from "@/hooks/useAI";

interface AITranslateButtonProps {
  text: string;
  annotationId?: string;
  onTranslated?: (translatedText: string, targetLanguage: string) => void;
  size?: "sm" | "md";
  showLanguage?: boolean;
}

export function AITranslateButton({
  text,
  annotationId,
  onTranslated,
  size = "sm",
  showLanguage = true,
}: AITranslateButtonProps) {
  const [targetLanguage, setTargetLanguage] = useState<"fr" | "en">("fr");
  const [showDropdown, setShowDropdown] = useState(false);
  const { translation, isLoading, error, translate, detectLanguage, reset } = useAITranslate();
  const [detectedLang, setDetectedLang] = useState<string | null>(null);

  // Detect language on mount
  useEffect(() => {
    if (text && text.length > 10) {
      detectLanguage(text).then((lang) => {
        if (lang) {
          setDetectedLang(lang);
          // Set target to opposite of detected
          setTargetLanguage(lang === "fr" ? "en" : "fr");
        }
      });
    }
  }, [text, detectLanguage]);

  const handleTranslate = useCallback(async () => {
    const result = await translate(text, targetLanguage, annotationId);
    if (result) {
      onTranslated?.(result.translatedText, targetLanguage);
    }
  }, [text, targetLanguage, annotationId, translate, onTranslated]);

  const toggleLanguage = useCallback(() => {
    setTargetLanguage((prev) => (prev === "fr" ? "en" : "fr"));
    reset();
  }, [reset]);

  const sizeClasses = size === "sm" ? "text-xs px-2 py-1" : "text-sm px-3 py-1.5";

  return (
    <div className="relative inline-flex items-center gap-1">
      {/* Main translate button */}
      <button
        onClick={handleTranslate}
        disabled={isLoading || !text}
        className={`${sizeClasses} inline-flex items-center gap-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-white/60 hover:text-white transition-colors disabled:opacity-50 disabled:cursor-not-allowed`}
      >
        {isLoading ? (
          <div className="w-3 h-3 border border-white/30 border-t-white rounded-full animate-spin" />
        ) : (
          <svg
            className="w-3 h-3"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M3 5h12M9 3v2m1.048 9.5A18.022 18.022 0 016.412 9m6.088 9h7M11 21l5-10 5 10M12.751 5C11.783 10.77 8.07 15.61 3 18.129"
            />
          </svg>
        )}
        <span>Traduire</span>
        {showLanguage && (
          <span className="text-white/40">
            {targetLanguage === "fr" ? "FR" : "EN"}
          </span>
        )}
      </button>

      {/* Language toggle */}
      <button
        onClick={toggleLanguage}
        className={`${size === "sm" ? "p-1" : "p-1.5"} rounded-lg bg-white/5 hover:bg-white/10 text-white/40 hover:text-white transition-colors`}
        title="Changer la langue cible"
      >
        <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4"
          />
        </svg>
      </button>

      {/* Detected language indicator */}
      {detectedLang && !translation && (
        <span className="text-xs text-white/30">
          ({detectedLang.toUpperCase()})
        </span>
      )}
    </div>
  );
}

// Translation result display
interface TranslationResultProps {
  originalText: string;
  translatedText: string;
  detectedLanguage: string;
  targetLanguage: string;
  onClose?: () => void;
  onCopy?: () => void;
}

export function TranslationResult({
  originalText,
  translatedText,
  detectedLanguage,
  targetLanguage,
  onClose,
  onCopy,
}: TranslationResultProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = useCallback(() => {
    navigator.clipboard.writeText(translatedText);
    setCopied(true);
    onCopy?.();
    setTimeout(() => setCopied(false), 2000);
  }, [translatedText, onCopy]);

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 10 }}
      className="bg-white/5 rounded-lg border border-white/10 overflow-hidden"
    >
      {/* Header */}
      <div className="flex items-center justify-between px-3 py-2 border-b border-white/10 bg-white/5">
        <div className="flex items-center gap-2 text-xs">
          <span className="px-1.5 py-0.5 rounded bg-white/10 text-white/60 uppercase">
            {detectedLanguage}
          </span>
          <svg className="w-3 h-3 text-white/40" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M14 5l7 7m0 0l-7 7m7-7H3"
            />
          </svg>
          <span className="px-1.5 py-0.5 rounded bg-orange/20 text-orange uppercase">
            {targetLanguage}
          </span>
        </div>
        <div className="flex items-center gap-1">
          <button
            onClick={handleCopy}
            className="p-1 rounded hover:bg-white/10 transition-colors"
            title="Copier la traduction"
          >
            {copied ? (
              <svg className="w-4 h-4 text-green-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
              </svg>
            ) : (
              <svg className="w-4 h-4 text-white/40" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z"
                />
              </svg>
            )}
          </button>
          {onClose && (
            <button
              onClick={onClose}
              className="p-1 rounded hover:bg-white/10 transition-colors"
            >
              <svg className="w-4 h-4 text-white/40" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          )}
        </div>
      </div>

      {/* Content */}
      <div className="p-3 space-y-2">
        <p className="text-sm text-white/50 line-through">{originalText}</p>
        <p className="text-sm text-white">{translatedText}</p>
      </div>
    </motion.div>
  );
}

// Inline translation component
interface InlineTranslateProps {
  text: string;
  annotationId?: string;
  className?: string;
}

export function InlineTranslate({ text, annotationId, className = "" }: InlineTranslateProps) {
  const [showTranslation, setShowTranslation] = useState(false);
  const { translation, isLoading, translate, reset } = useAITranslate();

  const handleTranslate = useCallback(
    async (lang: "fr" | "en") => {
      await translate(text, lang, annotationId);
      setShowTranslation(true);
    },
    [text, annotationId, translate]
  );

  const handleClose = useCallback(() => {
    setShowTranslation(false);
    reset();
  }, [reset]);

  return (
    <div className={className}>
      {!showTranslation ? (
        <AITranslateButton
          text={text}
          annotationId={annotationId}
          onTranslated={() => setShowTranslation(true)}
        />
      ) : null}

      <AnimatePresence>
        {showTranslation && translation && (
          <TranslationResult
            originalText={translation.originalText}
            translatedText={translation.translatedText}
            detectedLanguage={translation.detectedLanguage}
            targetLanguage={translation.targetLanguage}
            onClose={handleClose}
          />
        )}
      </AnimatePresence>
    </div>
  );
}

// Auto-translate toggle for settings
interface AutoTranslateToggleProps {
  enabled: boolean;
  targetLanguage: "fr" | "en";
  onToggle: (enabled: boolean) => void;
  onLanguageChange: (lang: "fr" | "en") => void;
}

export function AutoTranslateToggle({
  enabled,
  targetLanguage,
  onToggle,
  onLanguageChange,
}: AutoTranslateToggleProps) {
  return (
    <div className="flex items-center justify-between p-4 bg-white/5 rounded-lg">
      <div className="flex items-center gap-3">
        <div className="w-8 h-8 rounded-lg bg-orange/20 flex items-center justify-center">
          <svg className="w-5 h-5 text-orange" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M3 5h12M9 3v2m1.048 9.5A18.022 18.022 0 016.412 9m6.088 9h7M11 21l5-10 5 10M12.751 5C11.783 10.77 8.07 15.61 3 18.129"
            />
          </svg>
        </div>
        <div>
          <h3 className="font-medium text-white">Traduction automatique</h3>
          <p className="text-sm text-white/60">
            Traduire automatiquement les commentaires
          </p>
        </div>
      </div>

      <div className="flex items-center gap-3">
        {/* Language selector */}
        <div className="flex items-center gap-1 bg-white/5 rounded-lg p-1">
          <button
            onClick={() => onLanguageChange("fr")}
            className={`px-2 py-1 text-xs rounded transition-colors ${
              targetLanguage === "fr"
                ? "bg-orange text-white"
                : "text-white/60 hover:text-white"
            }`}
          >
            FR
          </button>
          <button
            onClick={() => onLanguageChange("en")}
            className={`px-2 py-1 text-xs rounded transition-colors ${
              targetLanguage === "en"
                ? "bg-orange text-white"
                : "text-white/60 hover:text-white"
            }`}
          >
            EN
          </button>
        </div>

        {/* Toggle switch */}
        <button
          onClick={() => onToggle(!enabled)}
          className={`relative w-11 h-6 rounded-full transition-colors ${
            enabled ? "bg-orange" : "bg-white/20"
          }`}
        >
          <motion.div
            className="absolute top-1 left-1 w-4 h-4 bg-white rounded-full"
            animate={{ x: enabled ? 20 : 0 }}
            transition={{ type: "spring", stiffness: 500, damping: 30 }}
          />
        </button>
      </div>
    </div>
  );
}

// Batch translation component for multiple annotations
interface BatchTranslateProps {
  texts: Array<{ id: string; text: string }>;
  targetLanguage: "fr" | "en";
  onComplete?: (translations: Array<{ id: string; translatedText: string }>) => void;
}

export function BatchTranslate({ texts, targetLanguage, onComplete }: BatchTranslateProps) {
  const [progress, setProgress] = useState(0);
  const [isTranslating, setIsTranslating] = useState(false);
  const { translate } = useAITranslate();

  const handleBatchTranslate = useCallback(async () => {
    setIsTranslating(true);
    setProgress(0);

    const translations: Array<{ id: string; translatedText: string }> = [];

    for (let i = 0; i < texts.length; i++) {
      const item = texts[i];
      const result = await translate(item.text, targetLanguage);
      if (result) {
        translations.push({
          id: item.id,
          translatedText: result.translatedText,
        });
      }
      setProgress(((i + 1) / texts.length) * 100);
    }

    setIsTranslating(false);
    onComplete?.(translations);
  }, [texts, targetLanguage, translate, onComplete]);

  return (
    <div className="space-y-3">
      <button
        onClick={handleBatchTranslate}
        disabled={isTranslating || texts.length === 0}
        className="w-full py-2 px-4 bg-orange hover:bg-orange/90 disabled:bg-orange/50 text-white rounded-lg font-medium transition-colors flex items-center justify-center gap-2"
      >
        {isTranslating ? (
          <>
            <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
            Traduction en cours...
          </>
        ) : (
          <>
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M3 5h12M9 3v2m1.048 9.5A18.022 18.022 0 016.412 9m6.088 9h7M11 21l5-10 5 10M12.751 5C11.783 10.77 8.07 15.61 3 18.129"
              />
            </svg>
            Traduire {texts.length} commentaires en {targetLanguage === "fr" ? "francais" : "anglais"}
          </>
        )}
      </button>

      {isTranslating && (
        <div className="space-y-1">
          <div className="h-1 bg-white/10 rounded-full overflow-hidden">
            <motion.div
              className="h-full bg-orange"
              initial={{ width: 0 }}
              animate={{ width: `${progress}%` }}
            />
          </div>
          <p className="text-xs text-white/40 text-center">
            {Math.round(progress)}% complete
          </p>
        </div>
      )}
    </div>
  );
}
