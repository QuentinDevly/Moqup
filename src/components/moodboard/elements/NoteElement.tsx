"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import type { ElementComponentProps, NoteFontSize } from "@/types/moodboard";
import { NOTE_COLORS } from "@/types/moodboard";

const FONT_SIZES: Record<NoteFontSize, number> = {
  small: 12,
  medium: 14,
  large: 18,
};

export default function NoteElement({
  element,
  isEditing,
  onStartEdit,
  onEndEdit,
  onContentChange,
  onStyleChange,
}: ElementComponentProps) {
  const textRef = useRef<HTMLTextAreaElement>(null);
  const [localText, setLocalText] = useState(element.content.noteText || "");
  const [showColorPicker, setShowColorPicker] = useState(false);

  const {
    noteText = "",
    noteFontSize = "medium",
  } = element.content;

  const backgroundColor = element.style.backgroundColor || NOTE_COLORS[0].value;
  const textColor = element.style.color || NOTE_COLORS[0].textColor;

  // Find current color option
  const currentColorOption = NOTE_COLORS.find(c => c.value === backgroundColor) || NOTE_COLORS[0];

  // Update local text when element changes (from external source)
  useEffect(() => {
    if (!isEditing) {
      setLocalText(element.content.noteText || "");
    }
  }, [element.content.noteText, isEditing]);

  // Focus textarea when editing starts
  useEffect(() => {
    if (isEditing && textRef.current) {
      textRef.current.focus();
      // Move cursor to end
      const length = textRef.current.value.length;
      textRef.current.setSelectionRange(length, length);
    }
  }, [isEditing]);

  const handleTextChange = useCallback((e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setLocalText(e.target.value);
  }, []);

  const handleBlur = useCallback(() => {
    if (localText !== noteText) {
      onContentChange({ noteText: localText });
    }
    onEndEdit();
    setShowColorPicker(false);
  }, [localText, noteText, onContentChange, onEndEdit]);

  const handleKeyDown = useCallback((e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Escape") {
      setLocalText(noteText);
      onEndEdit();
    }
    e.stopPropagation();
  }, [noteText, onEndEdit]);

  const handleColorChange = useCallback((color: typeof NOTE_COLORS[number]) => {
    onStyleChange({
      backgroundColor: color.value,
      color: color.textColor,
    });
    setShowColorPicker(false);
  }, [onStyleChange]);

  const handleFontSizeChange = useCallback((size: NoteFontSize) => {
    onContentChange({ noteFontSize: size });
  }, [onContentChange]);

  const fontSize = FONT_SIZES[noteFontSize];

  return (
    <div
      className="relative w-full h-full"
      style={{
        backgroundColor,
        borderRadius: element.style.borderRadius || 8,
        boxShadow: "0 4px 12px rgba(0, 0, 0, 0.15)",
      }}
      onDoubleClick={(e) => {
        e.stopPropagation();
        onStartEdit();
      }}
    >
      {/* Fold corner effect */}
      <div
        className="absolute top-0 right-0 w-6 h-6 pointer-events-none"
        style={{
          background: `linear-gradient(135deg, transparent 50%, rgba(0,0,0,0.1) 50%)`,
          borderTopRightRadius: element.style.borderRadius || 8,
        }}
      />

      {/* Content area */}
      <div className="w-full h-full p-3 overflow-hidden">
        {isEditing ? (
          <textarea
            ref={textRef}
            value={localText}
            onChange={handleTextChange}
            onBlur={handleBlur}
            onKeyDown={handleKeyDown}
            className="w-full h-full bg-transparent border-none outline-none resize-none"
            style={{
              fontSize: `${fontSize}px`,
              color: textColor,
              lineHeight: 1.5,
            }}
            placeholder="Add note..."
          />
        ) : (
          <div
            className="w-full h-full overflow-auto"
            style={{
              fontSize: `${fontSize}px`,
              color: textColor,
              lineHeight: 1.5,
              whiteSpace: "pre-wrap",
              wordBreak: "break-word",
            }}
          >
            {noteText || (
              <span style={{ opacity: 0.5 }}>Double-click to edit</span>
            )}
          </div>
        )}
      </div>

      {/* Editing toolbar */}
      <AnimatePresence>
        {isEditing && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 10 }}
            className="absolute -top-12 left-0 z-50"
            onMouseDown={(e) => e.preventDefault()}
          >
            <div className="bg-bg-card border border-border rounded-xl px-2 py-1 shadow-xl flex items-center gap-1">
              {/* Font size options */}
              {(["small", "medium", "large"] as NoteFontSize[]).map((size) => (
                <button
                  key={size}
                  onClick={() => handleFontSizeChange(size)}
                  className={`h-7 px-2 rounded-lg text-xs font-medium capitalize transition-colors ${
                    noteFontSize === size
                      ? "text-orange bg-orange/10"
                      : "text-text-secondary hover:text-text hover:bg-bg-elevated"
                  }`}
                >
                  {size}
                </button>
              ))}

              <div className="w-px h-5 bg-border" />

              {/* Color picker toggle */}
              <div className="relative">
                <button
                  onClick={() => setShowColorPicker(!showColorPicker)}
                  className="w-7 h-7 flex items-center justify-center rounded-lg hover:bg-bg-elevated transition-colors"
                  title="Note color"
                >
                  <div
                    className="w-4 h-4 rounded-full border-2 border-border"
                    style={{ backgroundColor }}
                  />
                </button>

                {/* Color picker dropdown */}
                <AnimatePresence>
                  {showColorPicker && (
                    <motion.div
                      initial={{ opacity: 0, scale: 0.95 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.95 }}
                      className="absolute top-full left-0 mt-1 bg-bg-card border border-border rounded-xl p-2 shadow-xl z-60"
                    >
                      <div className="grid grid-cols-3 gap-1">
                        {NOTE_COLORS.map((color) => (
                          <button
                            key={color.value}
                            onClick={() => handleColorChange(color)}
                            className={`w-8 h-8 rounded-lg transition-transform hover:scale-110 ${
                              backgroundColor === color.value
                                ? "ring-2 ring-orange ring-offset-2 ring-offset-bg-card"
                                : ""
                            }`}
                            style={{ backgroundColor: color.value }}
                            title={color.name}
                          />
                        ))}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Border if set */}
      {element.style.borderWidth && element.style.borderWidth > 0 && (
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            border: `${element.style.borderWidth}px solid ${element.style.borderColor || "transparent"}`,
            borderRadius: element.style.borderRadius || 8,
          }}
        />
      )}
    </div>
  );
}
