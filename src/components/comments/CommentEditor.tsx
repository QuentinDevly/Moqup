"use client";

import { useState, useCallback, useRef, useEffect } from "react";
import { parseMarkdown, type ParsedToken } from "@/lib/markdown";

interface CommentEditorProps {
  value: string;
  onChange: (value: string) => void;
  onSubmit?: () => void;
  placeholder?: string;
  disabled?: boolean;
  minRows?: number;
  maxRows?: number;
  showPreview?: boolean;
  showToolbar?: boolean;
  quotedText?: string;
  onClearQuote?: () => void;
  brandColor?: string;
  className?: string;
}

export default function CommentEditor({
  value,
  onChange,
  onSubmit,
  placeholder = "Ecris ton commentaire...",
  disabled = false,
  minRows = 2,
  maxRows = 8,
  showPreview = true,
  showToolbar = true,
  quotedText,
  onClearQuote,
  brandColor = "#ff6600",
  className = "",
}: CommentEditorProps) {
  const [isPreviewMode, setIsPreviewMode] = useState(false);
  const [parsedContent, setParsedContent] = useState<ParsedToken[]>([]);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Parse content for preview
  useEffect(() => {
    if (isPreviewMode) {
      setParsedContent(parseMarkdown(value));
    }
  }, [value, isPreviewMode]);

  // Auto-resize textarea
  useEffect(() => {
    const textarea = textareaRef.current;
    if (textarea && !isPreviewMode) {
      textarea.style.height = "auto";
      const lineHeight = 20;
      const minHeight = lineHeight * minRows;
      const maxHeight = lineHeight * maxRows;
      const newHeight = Math.min(Math.max(textarea.scrollHeight, minHeight), maxHeight);
      textarea.style.height = `${newHeight}px`;
    }
  }, [value, isPreviewMode, minRows, maxRows]);

  const insertFormatting = useCallback(
    (prefix: string, suffix: string = prefix) => {
      const textarea = textareaRef.current;
      if (!textarea) return;

      const start = textarea.selectionStart;
      const end = textarea.selectionEnd;
      const selectedText = value.substring(start, end);

      const newValue =
        value.substring(0, start) +
        prefix +
        selectedText +
        suffix +
        value.substring(end);

      onChange(newValue);

      // Restore cursor position
      setTimeout(() => {
        textarea.focus();
        if (selectedText) {
          textarea.setSelectionRange(
            start + prefix.length,
            end + prefix.length
          );
        } else {
          textarea.setSelectionRange(
            start + prefix.length,
            start + prefix.length
          );
        }
      }, 0);
    },
    [value, onChange]
  );

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      // Submit on Enter (without Shift)
      if (e.key === "Enter" && !e.shiftKey && onSubmit) {
        e.preventDefault();
        onSubmit();
        return;
      }

      // Keyboard shortcuts for formatting
      if (e.ctrlKey || e.metaKey) {
        switch (e.key) {
          case "b":
            e.preventDefault();
            insertFormatting("**");
            break;
          case "i":
            e.preventDefault();
            insertFormatting("*");
            break;
          case "e":
            e.preventDefault();
            insertFormatting("`");
            break;
        }
      }
    },
    [onSubmit, insertFormatting]
  );

  const handleAddBulletList = useCallback(() => {
    const textarea = textareaRef.current;
    if (!textarea) return;

    const start = textarea.selectionStart;
    const beforeCursor = value.substring(0, start);
    const afterCursor = value.substring(start);

    // Check if we're at the start of a line
    const lastNewline = beforeCursor.lastIndexOf("\n");
    const lineStart = lastNewline === -1 ? 0 : lastNewline + 1;
    const currentLineBeforeCursor = beforeCursor.substring(lineStart);

    // If there's content before cursor on this line, add newline first
    const prefix = currentLineBeforeCursor.trim() ? "\n- " : "- ";

    const newValue = beforeCursor + prefix + afterCursor;
    onChange(newValue);

    setTimeout(() => {
      textarea.focus();
      const newCursorPos = start + prefix.length;
      textarea.setSelectionRange(newCursorPos, newCursorPos);
    }, 0);
  }, [value, onChange]);

  const renderPreview = () => {
    if (!parsedContent.length) {
      return (
        <p className="text-text-muted italic">Rien a previsualiser...</p>
      );
    }

    return (
      <div className="prose prose-sm max-w-none">
        {parsedContent.map((token, idx) => {
          switch (token.type) {
            case "bold":
              return <strong key={idx}>{token.content}</strong>;
            case "italic":
              return <em key={idx}>{token.content}</em>;
            case "code":
              return (
                <code
                  key={idx}
                  className="px-1.5 py-0.5 bg-bg-elevated rounded text-orange font-mono text-xs"
                >
                  {token.content}
                </code>
              );
            case "link":
              return (
                <a
                  key={idx}
                  href={token.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-orange underline hover:no-underline"
                >
                  {token.content}
                </a>
              );
            case "list_item":
              return (
                <li key={idx} className="ml-4">
                  {token.content}
                </li>
              );
            case "newline":
              return <br key={idx} />;
            case "text":
            default:
              return <span key={idx}>{token.content}</span>;
          }
        })}
      </div>
    );
  };

  return (
    <div className={`rounded-xl border border-border bg-bg-elevated overflow-hidden ${className}`}>
      {/* Quoted text banner */}
      {quotedText && (
        <div
          className="px-3 py-2 bg-bg-subtle border-b border-border flex items-start gap-2"
          style={{ borderLeftColor: brandColor, borderLeftWidth: 3 }}
        >
          <div className="flex-1 min-w-0">
            <p className="text-xs text-text-muted font-medium mb-1">Reponse a :</p>
            <p className="text-sm text-text-secondary italic truncate">
              &quot;{quotedText}&quot;
            </p>
          </div>
          <button
            onClick={onClearQuote}
            className="shrink-0 w-6 h-6 rounded-full bg-bg-elevated hover:bg-bg-card flex items-center justify-center text-text-muted hover:text-text transition-colors"
          >
            <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
              <path
                d="M9 3L3 9M3 3l6 6"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
              />
            </svg>
          </button>
        </div>
      )}

      {/* Toolbar */}
      {showToolbar && (
        <div className="px-2 py-1.5 border-b border-border flex items-center gap-1">
          <button
            type="button"
            onClick={() => insertFormatting("**")}
            className="w-7 h-7 rounded-lg flex items-center justify-center text-text-muted hover:text-text hover:bg-bg-subtle transition-colors"
            title="Gras (Ctrl+B)"
          >
            <span className="font-bold text-sm">B</span>
          </button>
          <button
            type="button"
            onClick={() => insertFormatting("*")}
            className="w-7 h-7 rounded-lg flex items-center justify-center text-text-muted hover:text-text hover:bg-bg-subtle transition-colors"
            title="Italique (Ctrl+I)"
          >
            <span className="italic text-sm">I</span>
          </button>
          <button
            type="button"
            onClick={() => insertFormatting("`")}
            className="w-7 h-7 rounded-lg flex items-center justify-center text-text-muted hover:text-text hover:bg-bg-subtle transition-colors"
            title="Code (Ctrl+E)"
          >
            <span className="font-mono text-xs">&lt;/&gt;</span>
          </button>
          <button
            type="button"
            onClick={handleAddBulletList}
            className="w-7 h-7 rounded-lg flex items-center justify-center text-text-muted hover:text-text hover:bg-bg-subtle transition-colors"
            title="Liste a puces"
          >
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
              <circle cx="3" cy="4" r="1" fill="currentColor" />
              <circle cx="3" cy="7" r="1" fill="currentColor" />
              <circle cx="3" cy="10" r="1" fill="currentColor" />
              <path
                d="M6 4h6M6 7h6M6 10h6"
                stroke="currentColor"
                strokeWidth="1.25"
                strokeLinecap="round"
              />
            </svg>
          </button>

          <div className="flex-1" />

          {/* Preview toggle */}
          {showPreview && (
            <button
              type="button"
              onClick={() => setIsPreviewMode(!isPreviewMode)}
              className={`px-2 py-1 rounded-lg text-xs font-medium transition-colors ${
                isPreviewMode
                  ? "bg-orange-muted text-orange"
                  : "text-text-muted hover:text-text hover:bg-bg-subtle"
              }`}
              style={{
                backgroundColor: isPreviewMode ? `${brandColor}20` : undefined,
                color: isPreviewMode ? brandColor : undefined,
              }}
            >
              {isPreviewMode ? "Editer" : "Apercu"}
            </button>
          )}
        </div>
      )}

      {/* Editor / Preview */}
      <div className="p-3">
        {isPreviewMode ? (
          <div className="min-h-[60px] text-sm text-text">{renderPreview()}</div>
        ) : (
          <textarea
            ref={textareaRef}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={placeholder}
            disabled={disabled}
            className="w-full bg-transparent text-sm text-text placeholder:text-text-muted resize-none focus:outline-none"
            style={{
              minHeight: `${minRows * 20}px`,
            }}
          />
        )}
      </div>

      {/* Footer with hints */}
      <div className="px-3 py-2 border-t border-border bg-bg-subtle/50">
        <p className="text-[10px] text-text-muted flex items-center gap-3">
          <span className="flex items-center gap-1">
            <kbd className="px-1 py-0.5 bg-bg-elevated rounded font-mono">Enter</kbd>
            envoyer
          </span>
          <span className="flex items-center gap-1">
            <kbd className="px-1 py-0.5 bg-bg-elevated rounded font-mono">Shift+Enter</kbd>
            nouvelle ligne
          </span>
          <span className="flex items-center gap-1">
            **texte** = <strong>gras</strong>
          </span>
          <span className="flex items-center gap-1">
            *texte* = <em>italique</em>
          </span>
        </p>
      </div>
    </div>
  );
}

// Simple inline editor for quick edits
interface InlineEditorProps {
  value: string;
  onSave: (value: string) => void;
  onCancel: () => void;
  disabled?: boolean;
  brandColor?: string;
}

export function InlineEditor({
  value,
  onSave,
  onCancel,
  disabled = false,
  brandColor = "#ff6600",
}: InlineEditorProps) {
  const [editValue, setEditValue] = useState(value);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    inputRef.current?.focus();
    inputRef.current?.select();
  }, []);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      if (editValue.trim()) {
        onSave(editValue.trim());
      }
    } else if (e.key === "Escape") {
      onCancel();
    }
  };

  return (
    <div className="space-y-2">
      <textarea
        ref={inputRef}
        value={editValue}
        onChange={(e) => setEditValue(e.target.value)}
        onKeyDown={handleKeyDown}
        disabled={disabled}
        className="w-full p-3 rounded-xl bg-bg-elevated border border-border text-sm resize-none focus:ring-2 focus:border-transparent"
        style={{
          // @ts-ignore - CSS custom property
          "--tw-ring-color": brandColor
        }}
        rows={3}
      />
      <div className="flex gap-2">
        <button
          onClick={() => editValue.trim() && onSave(editValue.trim())}
          disabled={disabled || !editValue.trim()}
          className="px-3 py-1.5 text-xs font-medium rounded-lg text-black disabled:opacity-50"
          style={{ backgroundColor: brandColor }}
        >
          Enregistrer
        </button>
        <button
          onClick={onCancel}
          disabled={disabled}
          className="px-3 py-1.5 text-xs font-medium rounded-lg bg-bg-subtle text-text-muted hover:bg-bg-elevated disabled:opacity-50"
        >
          Annuler
        </button>
      </div>
    </div>
  );
}
