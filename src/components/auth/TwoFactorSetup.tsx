"use client";

import { useState, useEffect } from "react";
import { QRCodeSVG } from "qrcode.react";

interface TwoFactorSetupProps {
  onComplete: (backupCodes: string[]) => void;
  onCancel: () => void;
}

type SetupStep = "intro" | "qr" | "verify" | "backup" | "complete";

export default function TwoFactorSetup({ onComplete, onCancel }: TwoFactorSetupProps) {
  const [step, setStep] = useState<SetupStep>("intro");
  const [qrCodeUrl, setQrCodeUrl] = useState<string>("");
  const [manualKey, setManualKey] = useState<string>("");
  const [verificationCode, setVerificationCode] = useState("");
  const [backupCodes, setBackupCodes] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showManualKey, setShowManualKey] = useState(false);
  const [copiedKey, setCopiedKey] = useState(false);
  const [copiedCodes, setCopiedCodes] = useState(false);

  // Initialize 2FA setup
  useEffect(() => {
    if (step === "qr" && !qrCodeUrl) {
      initializeSetup();
    }
  }, [step, qrCodeUrl]);

  const initializeSetup = async () => {
    setLoading(true);
    setError(null);

    try {
      const response = await fetch("/api/auth/2fa/setup", {
        method: "POST",
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Erreur lors de la configuration");
      }

      setQrCodeUrl(data.qrCodeUrl);
      setManualKey(data.manualEntryKey);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Une erreur est survenue");
    } finally {
      setLoading(false);
    }
  };

  const handleVerify = async () => {
    if (verificationCode.length !== 6) {
      setError("Le code doit contenir 6 chiffres");
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const response = await fetch("/api/auth/2fa/enable", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: verificationCode }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Code invalide");
      }

      setBackupCodes(data.backupCodes);
      setStep("backup");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Une erreur est survenue");
    } finally {
      setLoading(false);
    }
  };

  const copyToClipboard = async (text: string, type: "key" | "codes") => {
    try {
      await navigator.clipboard.writeText(text);
      if (type === "key") {
        setCopiedKey(true);
        setTimeout(() => setCopiedKey(false), 2000);
      } else {
        setCopiedCodes(true);
        setTimeout(() => setCopiedCodes(false), 2000);
      }
    } catch {
      console.error("Failed to copy to clipboard");
    }
  };

  const downloadBackupCodes = () => {
    const content = `Moqup - Codes de secours 2FA
=============================

Ces codes peuvent être utilisés une seule fois chacun
pour vous connecter si vous n'avez pas accès à votre
application d'authentification.

Conservez-les dans un endroit sûr.

${backupCodes.join("\n")}

Générés le: ${new Date().toLocaleDateString("fr-FR")}
`;

    const blob = new Blob([content], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "moqup-backup-codes.txt";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleComplete = () => {
    onComplete(backupCodes);
  };

  // Render steps
  const renderIntro = () => (
    <div className="text-center">
      <div className="w-20 h-20 rounded-2xl bg-orange-muted flex items-center justify-center mx-auto mb-6">
        <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="var(--orange)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
          <path d="M7 11V7a5 5 0 0 1 10 0v4" />
        </svg>
      </div>

      <h2 className="text-headline mb-3">Activer la 2FA</h2>
      <p className="text-body text-text-secondary mb-8">
        Protège ton compte avec une double authentification. Tu auras besoin
        d&apos;une application comme Google Authenticator, Authy ou 1Password.
      </p>

      <div className="bg-bg-elevated rounded-xl p-4 mb-8 text-left">
        <h3 className="text-sm font-medium mb-3">Applications recommandées :</h3>
        <ul className="space-y-2 text-sm text-text-secondary">
          <li className="flex items-center gap-2">
            <span className="w-1.5 h-1.5 rounded-full bg-orange" />
            Google Authenticator (iOS / Android)
          </li>
          <li className="flex items-center gap-2">
            <span className="w-1.5 h-1.5 rounded-full bg-orange" />
            Authy (iOS / Android / Desktop)
          </li>
          <li className="flex items-center gap-2">
            <span className="w-1.5 h-1.5 rounded-full bg-orange" />
            1Password (avec abonnement)
          </li>
          <li className="flex items-center gap-2">
            <span className="w-1.5 h-1.5 rounded-full bg-orange" />
            Microsoft Authenticator
          </li>
        </ul>
      </div>

      <div className="flex gap-3">
        <button onClick={onCancel} className="btn btn-secondary flex-1">
          Annuler
        </button>
        <button onClick={() => setStep("qr")} className="btn btn-primary flex-1">
          Commencer
        </button>
      </div>
    </div>
  );

  const renderQR = () => (
    <div className="text-center">
      <h2 className="text-headline mb-2">Scanner le QR code</h2>
      <p className="text-body text-text-secondary mb-6">
        Ouvre ton application d&apos;authentification et scanne ce QR code
      </p>

      {loading ? (
        <div className="w-48 h-48 mx-auto mb-6 bg-bg-elevated rounded-xl flex items-center justify-center">
          <div className="w-8 h-8 border-2 border-orange border-t-transparent rounded-full animate-spin" />
        </div>
      ) : qrCodeUrl ? (
        <div className="bg-white p-4 rounded-xl inline-block mb-6">
          <QRCodeSVG
            value={qrCodeUrl}
            size={192}
            level="M"
            bgColor="#ffffff"
            fgColor="#000000"
          />
        </div>
      ) : null}

      {error && (
        <div className="p-4 rounded-xl bg-error/10 border border-error/20 mb-6">
          <p className="text-error text-sm">{error}</p>
        </div>
      )}

      <button
        onClick={() => setShowManualKey(!showManualKey)}
        className="text-orange text-sm hover:underline mb-6 block mx-auto"
      >
        {showManualKey ? "Masquer la clé" : "Impossible de scanner ? Entrer manuellement"}
      </button>

      {showManualKey && manualKey && (
        <div className="bg-bg-elevated rounded-xl p-4 mb-6">
          <p className="text-xs text-text-muted mb-2">Clé secrète :</p>
          <div className="flex items-center justify-center gap-2">
            <code className="text-sm font-mono text-text-primary tracking-wider">
              {manualKey}
            </code>
            <button
              onClick={() => copyToClipboard(manualKey.replace(/\s/g, ""), "key")}
              className="p-1.5 rounded-lg hover:bg-bg-hover transition-colors"
              title="Copier"
            >
              {copiedKey ? (
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="var(--success)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M13.5 4.5L6 12L2.5 8.5" />
                </svg>
              ) : (
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="var(--text-muted)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="5" y="5" width="9" height="9" rx="1" />
                  <path d="M2 11V3a1 1 0 0 1 1-1h8" />
                </svg>
              )}
            </button>
          </div>
        </div>
      )}

      <div className="flex gap-3">
        <button onClick={onCancel} className="btn btn-secondary flex-1">
          Annuler
        </button>
        <button onClick={() => setStep("verify")} className="btn btn-primary flex-1">
          Suivant
        </button>
      </div>
    </div>
  );

  const renderVerify = () => (
    <div className="text-center">
      <h2 className="text-headline mb-2">Vérifie le code</h2>
      <p className="text-body text-text-secondary mb-8">
        Entre le code à 6 chiffres affiché dans ton application
      </p>

      <div className="mb-6">
        <input
          type="text"
          value={verificationCode}
          onChange={(e) => {
            const value = e.target.value.replace(/\D/g, "").slice(0, 6);
            setVerificationCode(value);
            setError(null);
          }}
          className="input text-center text-2xl tracking-[0.5em] font-mono"
          placeholder="000000"
          maxLength={6}
          autoFocus
        />
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-error/10 border border-error/20 mb-6">
          <p className="text-error text-sm">{error}</p>
        </div>
      )}

      <div className="flex gap-3">
        <button onClick={() => setStep("qr")} className="btn btn-secondary flex-1">
          Retour
        </button>
        <button
          onClick={handleVerify}
          disabled={loading || verificationCode.length !== 6}
          className="btn btn-primary flex-1"
        >
          {loading ? "Vérification..." : "Vérifier"}
        </button>
      </div>
    </div>
  );

  const renderBackup = () => (
    <div>
      <div className="text-center mb-6">
        <div className="w-16 h-16 rounded-2xl bg-success/10 flex items-center justify-center mx-auto mb-4">
          <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="var(--success)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M20 6L9 17l-5-5" />
          </svg>
        </div>
        <h2 className="text-headline mb-2">2FA activée !</h2>
        <p className="text-body text-text-secondary">
          Sauvegarde ces codes de secours. Ils te permettront de te connecter
          si tu perds accès à ton application d&apos;authentification.
        </p>
      </div>

      <div className="bg-bg-elevated rounded-xl p-4 mb-4">
        <div className="flex items-center justify-between mb-3">
          <span className="text-sm font-medium">Codes de secours</span>
          <div className="flex gap-2">
            <button
              onClick={() => copyToClipboard(backupCodes.join("\n"), "codes")}
              className="text-xs text-orange hover:underline flex items-center gap-1"
            >
              {copiedCodes ? "Copié !" : "Copier"}
            </button>
            <button
              onClick={downloadBackupCodes}
              className="text-xs text-orange hover:underline flex items-center gap-1"
            >
              Télécharger
            </button>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-2">
          {backupCodes.map((code, index) => (
            <code
              key={index}
              className="text-sm font-mono text-text-primary bg-bg p-2 rounded-lg text-center"
            >
              {code}
            </code>
          ))}
        </div>
      </div>

      <div className="p-4 rounded-xl bg-warning/10 border border-warning/20 mb-6">
        <div className="flex gap-3">
          <svg width="20" height="20" viewBox="0 0 20 20" fill="none" className="flex-shrink-0 mt-0.5">
            <path
              d="M10 6v4M10 14h.01M8.57 2.72L1.51 14.94c-.7 1.21.17 2.72 1.57 2.72h14.1c1.4 0 2.27-1.51 1.57-2.72L11.43 2.72c-.7-1.21-2.46-1.21-3.16 0z"
              stroke="var(--warning)"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
          <div>
            <p className="text-sm font-medium text-warning mb-1">Important</p>
            <p className="text-xs text-text-secondary">
              Chaque code ne peut être utilisé qu&apos;une seule fois.
              Conserve-les dans un endroit sûr comme un gestionnaire de mots de passe.
            </p>
          </div>
        </div>
      </div>

      <button onClick={handleComplete} className="btn btn-primary w-full">
        J&apos;ai sauvegardé mes codes
      </button>
    </div>
  );

  return (
    <div className="card p-6 sm:p-8 max-w-md mx-auto">
      {step === "intro" && renderIntro()}
      {step === "qr" && renderQR()}
      {step === "verify" && renderVerify()}
      {step === "backup" && renderBackup()}
    </div>
  );
}
