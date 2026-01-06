"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import type { ElementComponentProps, TextAlignment } from "@/types/moodboard";

// Alignment icons
const AlignLeftIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <line x1="17" y1="10" x2="3" y2="10" />
    <line x1="21" y1="6" x2="3" y2="6" />
    <line x1="21" y1="14" x2="3" y2="14" />
    <line x1="17" y1="18" x2="3" y2="18" />
  </svg>
);

const AlignCenterIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <line x1="18" y1="10" x2="6" y2="10" />
    <line x1="21" y1="6" x2="3" y2="6" />
    <line x1="21" y1="14" x2="3" y2="14" />
    <line x1="18" y1="18" x2="6" y2="18" />
  </svg>
);

const AlignRightIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <line x1="21" y1="10" x2="7" y2="10" />
    <line x1="21" y1="6" x2="3" y2="6" />
    <line x1="21" y1="14" x2="3" y2="14" />
    <line x1="21" y1="18" x2="7" y2="18" />
  </svg>
);

const BoldIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
    <path d="M6 4h8a4 4 0 0 1 4 4 4 4 0 0 1-4 4H6z" />
    <path d="M6 12h9a4 4 0 0 1 4 4 4 4 0 0 1-4 4H6z" />
  </svg>
);

const FONT_SIZES = [12, 14, 16, 18, 20, 24, 28, 32, 40, 48, 64, 72];

export default function TextElement({
  element,
  isEditing,
  onStartEdit,
  onEndEdit,
  onContentChange,
  onStyleChange,
}: ElementComponentProps) {
  const textRef = useRef<HTMLTextAreaElement>(null);
  const [localText, setLocalText] = useState(element.content.text || "");
  const [showToolbar, setShowToolbar] = useState(false);
  const [showFontSizeMenu, setShowFontSizeMenu] = useState(false);

  const {
    text = "",
    fontSize = 16,
    fontWeight = 400,
    textAlign = "left",
    lineHeight = 1.5,
    fontFamily = "inherit",
  } = element.content;

  // Update local text when element changes (from external source)
  useEffect(() => {
    if (!isEditing) {
      setLocalText(element.content.text || "");
    }
  }, [element.content.text, isEditing]);

  // Focus textarea when editing starts
  useEffect(() => {
    if (isEditing && textRef.current) {
      textRef.current.focus();
      textRef.current.select();
      setShowToolbar(true);
    } else {
      setShowToolbar(false);
    }
  }, [isEditing]);

  const handleTextChange = useCallback((e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setLocalText(e.target.value);
  }, []);

  const handleBlur = useCallback(() => {
    // Save the text when blur
    if (localText !== text) {
      onContentChange({ text: localText });
    }
    onEndEdit();
  }, [localText, text, onContentChange, onEndEdit]);

  const handleKeyDown = useCallback((e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Escape") {
      setLocalText(text); // Revert changes
      onEndEdit();
    }
    // Don't propagate keyboard events when editing
    e.stopPropagation();
  }, [text, onEndEdit]);

  const handleFontSizeChange = useCallback((size: number) => {
    onContentChange({ fontSize: size });
    setShowFontSizeMenu(false);
  }, [onContentChange]);

  const handleAlignChange = useCallback((align: TextAlignment) => {
    onContentChange({ textAlign: align });
  }, [onContentChange]);

  const handleBoldToggle = useCallback(() => {
    onContentChange({ fontWeight: fontWeight === 700 ? 400 : 700 });
  }, [fontWeight, onContentChange]);

  const handleColorChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    onStyleChange({ color: e.target.value });
  }, [onStyleChange]);

  return (
    <div
      className="relative w-full h-full"
      onDoubleClick={(e) => {
        e.stopPropagation();
        onStartEdit();
      }}
    >
      {/* Editing mode */}
      {isEditing ? (
        <>
          <textarea
            ref={textRef}
            value={localText}
            onChange={handleTextChange}
            onBlur={handleBlur}
            onKeyDown={handleKeyDown}
            className="w-full h-full bg-transparent border-none outline-none resize-none overflow-hidden"
            style={{
              fontSize: `${fontSize}px`,
              fontWeight,
              fontFamily,
              textAlign,
              lineHeight,
              color: element.style.color || "#ffffff",
            }}
            placeholder="Type something..."
          />

          {/* Text formatting toolbar */}
          <AnimatePresence>
            {showToolbar && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 10 }}
                className="absolute -top-12 left-0 z-50"
                onMouseDown={(e) => e.preventDefault()} // Prevent blur on toolbar click
              >
                <div className="bg-bg-card border border-border rounded-xl px-2 py-1 shadow-xl flex items-center gap-1">
                  {/* Font size dropdown */}
                  <div className="relative">
                    <button
                      onClick={() => setShowFontSizeMenu(!showFontSizeMenu)}
                      className="h-7 px-2 flex items-center gap-1 rounded-lg text-xs font-medium text-text-secondary hover:text-text hover:bg-bg-elevated transition-colors"
                    >
                      {fontSize}
                      <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <polyline points="6 9 12 15 18 9" />
                      </svg>
                    </button>

                    {showFontSizeMenu && (
                      <div className="absolute top-full left-0 mt-1 bg-bg-card border border-border rounded-xl py-1 shadow-xl z-60 max-h-48 overflow-auto">
                        {FONT_SIZES.map((size) => (
                          <button
                            key={size}
                            onClick={() => handleFontSizeChange(size)}
                            className={`w-full px-3 py-1 text-xs text-left transition-colors ${
                              fontSize === size
                                ? "text-orange bg-orange/10"
                                : "text-text-secondary hover:text-text hover:bg-bg-elevated"
                            }`}
                          >
                            {size}px
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="w-px h-5 bg-border" />

                  {/* Bold */}
                  <button
                    onClick={handleBoldToggle}
                    className={`w-7 h-7 flex items-center justify-center rounded-lg transition-colors ${
                      fontWeight === 700
                        ? "text-orange bg-orange/10"
                        : "text-text-secondary hover:text-text hover:bg-bg-elevated"
                    }`}
                    title="Bold"
                  >
                    <BoldIcon />
                  </button>

                  <div className="w-px h-5 bg-border" />

                  {/* Text alignment */}
                  <button
                    onClick={() => handleAlignChange("left")}
                    className={`w-7 h-7 flex items-center justify-center rounded-lg transition-colors ${
                      textAlign === "left"
                        ? "text-orange bg-orange/10"
                        : "text-text-secondary hover:text-text hover:bg-bg-elevated"
                    }`}
                    title="Align left"
                  >
                    <AlignLeftIcon />
                  </button>
                  <button
                    onClick={() => handleAlignChange("center")}
                    className={`w-7 h-7 flex items-center justify-center rounded-lg transition-colors ${
                      textAlign === "center"
                        ? "text-orange bg-orange/10"
                        : "text-text-secondary hover:text-text hover:bg-bg-elevated"
                    }`}
                    title="Align center"
                  >
                    <AlignCenterIcon />
                  </button>
                  <button
                    onClick={() => handleAlignChange("right")}
                    className={`w-7 h-7 flex items-center justify-center rounded-lg transition-colors ${
                      textAlign === "right"
                        ? "text-orange bg-orange/10"
                        : "text-text-secondary hover:text-text hover:bg-bg-elevated"
                    }`}
                    title="Align right"
                  >
                    <AlignRightIcon />
                  </button>

                  <div className="w-px h-5 bg-border" />

                  {/* Color picker */}
                  <div className="relative">
                    <input
                      type="color"
                      value={element.style.color || "#ffffff"}
                      onChange={handleColorChange}
                      className="w-7 h-7 cursor-pointer rounded-lg border-0 bg-transparent p-0"
                      title="Text color"
                    />
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </>
      ) : (
        // Display mode
        <div
          className="w-full h-full overflow-hidden"
          style={{
            fontSize: `${fontSize}px`,
            fontWeight,
            fontFamily,
            textAlign,
            lineHeight,
            color: element.style.color || "#ffffff",
            whiteSpace: "pre-wrap",
            wordBreak: "break-word",
          }}
        >
          {text || (
            <span className="text-text-muted opacity-50">Double-click to edit</span>
          )}
        </div>
      )}

      {/* Background if set */}
      {element.style.backgroundColor && element.style.backgroundColor !== "transparent" && (
        <div
          className="absolute inset-0 -z-10 pointer-events-none"
          style={{
            backgroundColor: element.style.backgroundColor,
            borderRadius: element.style.borderRadius || 0,
            opacity: element.style.opacity ?? 1,
          }}
        />
      )}
    </div>
  );
}
