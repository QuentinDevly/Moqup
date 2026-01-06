"use client";

import { useState, useRef } from "react";
import { createClient } from "@/lib/supabase/client";

interface LogoUploaderProps {
  value: string | null;
  onChange: (url: string | null) => void;
  label?: string;
  description?: string;
  variant?: "square" | "wide" | "icon";
  workspaceId: string;
  disabled?: boolean;
  maxSizeKb?: number;
}

export default function LogoUploader({
  value,
  onChange,
  label = "Logo",
  description,
  variant = "square",
  workspaceId,
  disabled = false,
  maxSizeKb = 500,
}: LogoUploaderProps) {
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const supabase = createClient();

  // Dimensions based on variant
  const dimensions = {
    square: { width: "w-24", height: "h-24", aspect: "aspect-square" },
    wide: { width: "w-48", height: "h-16", aspect: "aspect-[3/1]" },
    icon: { width: "w-16", height: "h-16", aspect: "aspect-square" },
  };

  const dim = dimensions[variant];

  const handleFileSelect = async (file: File) => {
    setError(null);

    // Validate file type
    if (!file.type.startsWith("image/")) {
      setError("Le fichier doit etre une image (PNG, JPG, SVG)");
      return;
    }

    // Validate file size
    if (file.size > maxSizeKb * 1024) {
      setError(`Le fichier ne doit pas depasser ${maxSizeKb}KB`);
      return;
    }

    setUploading(true);

    try {
      // Generate unique filename
      const fileExt = file.name.split(".").pop()?.toLowerCase() || "png";
      const fileName = `${workspaceId}/branding/${variant}-${Date.now()}.${fileExt}`;

      // Upload to Supabase Storage
      const { error: uploadError } = await supabase.storage
        .from("files")
        .upload(fileName, file, {
          cacheControl: "3600",
          upsert: true,
        });

      if (uploadError) {
        throw uploadError;
      }

      // Get public URL
      const { data: urlData } = supabase.storage
        .from("files")
        .getPublicUrl(fileName);

      onChange(urlData.publicUrl);
    } catch (err: any) {
      setError(err.message || "Erreur lors de l'upload");
    } finally {
      setUploading(false);
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      handleFileSelect(file);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);

    if (disabled || uploading) return;

    const file = e.dataTransfer.files?.[0];
    if (file) {
      handleFileSelect(file);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    if (!disabled && !uploading) {
      setDragOver(true);
    }
  };

  const handleDragLeave = () => {
    setDragOver(false);
  };

  const handleRemove = () => {
    onChange(null);
    if (inputRef.current) {
      inputRef.current.value = "";
    }
  };

  return (
    <div>
      {label && <label className="label">{label}</label>}
      {description && (
        <p className="text-text-muted text-xs mb-3">{description}</p>
      )}

      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        onChange={handleInputChange}
        disabled={disabled || uploading}
        className="hidden"
      />

      {value ? (
        // Preview with remove option
        <div className="relative inline-block">
          <div
            className={`${dim.width} ${dim.height} rounded-xl border border-border overflow-hidden bg-bg-subtle flex items-center justify-center p-2`}
          >
            <img
              src={value}
              alt="Logo"
              className="max-w-full max-h-full object-contain"
            />
          </div>
          <div className="absolute -top-2 -right-2 flex gap-1">
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              disabled={disabled || uploading}
              className="w-7 h-7 rounded-full bg-bg-card border border-border flex items-center justify-center hover:bg-bg-subtle transition-colors"
              title="Remplacer"
            >
              <svg
                width="14"
                height="14"
                viewBox="0 0 14 14"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
              >
                <path d="M11.5 2.5L12 3l-8 8H2v-2l8-8z" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
            <button
              type="button"
              onClick={handleRemove}
              disabled={disabled || uploading}
              className="w-7 h-7 rounded-full bg-error/10 border border-error/20 flex items-center justify-center hover:bg-error/20 transition-colors text-error"
              title="Supprimer"
            >
              <svg
                width="14"
                height="14"
                viewBox="0 0 14 14"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
              >
                <path d="M10 4L4 10M4 4l6 6" strokeLinecap="round" />
              </svg>
            </button>
          </div>
        </div>
      ) : (
        // Upload zone
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          onDrop={handleDrop}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          disabled={disabled || uploading}
          className={`
            ${dim.width} ${dim.height} rounded-xl border-2 border-dashed transition-all
            flex flex-col items-center justify-center gap-2 p-4
            ${dragOver ? "border-orange bg-orange/5" : "border-border hover:border-border-light hover:bg-bg-subtle"}
            ${disabled ? "opacity-50 cursor-not-allowed" : "cursor-pointer"}
          `}
        >
          {uploading ? (
            <>
              <div className="w-6 h-6 border-2 border-orange border-t-transparent rounded-full animate-spin" />
              <span className="text-xs text-text-muted">Upload...</span>
            </>
          ) : (
            <>
              <svg
                width="24"
                height="24"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                className="text-text-muted"
              >
                <path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4" strokeLinecap="round" strokeLinejoin="round" />
                <path d="M17 8l-5-5-5 5" strokeLinecap="round" strokeLinejoin="round" />
                <path d="M12 3v12" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              <span className="text-xs text-text-muted text-center">
                Cliquer ou<br />glisser-deposer
              </span>
            </>
          )}
        </button>
      )}

      {/* File info */}
      <p className="text-text-muted text-xs mt-2">
        PNG, JPG ou SVG. Max {maxSizeKb}KB.
        {variant === "square" && " Format carre recommande."}
        {variant === "wide" && " Format horizontal recommande (3:1)."}
        {variant === "icon" && " Format carre recommande (favicon)."}
      </p>

      {error && (
        <p className="text-error text-xs mt-2">{error}</p>
      )}
    </div>
  );
}
