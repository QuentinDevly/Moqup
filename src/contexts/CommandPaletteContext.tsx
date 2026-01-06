"use client";

import React, {
  createContext,
  useContext,
  useState,
  useCallback,
  useEffect,
  ReactNode,
} from "react";

// Types
export interface RecentItem {
  id: string;
  type: "project" | "client" | "file" | "page";
  name: string;
  href: string;
  icon?: string;
  visitedAt: Date;
}

interface CommandPaletteContextType {
  isOpen: boolean;
  open: () => void;
  close: () => void;
  toggle: () => void;
  recentItems: RecentItem[];
  addRecentItem: (item: Omit<RecentItem, "visitedAt">) => void;
  clearRecentItems: () => void;
}

const CommandPaletteContext = createContext<CommandPaletteContextType | undefined>(
  undefined
);

const RECENT_ITEMS_KEY = "moqup_recent_items";
const MAX_RECENT_ITEMS = 5;

export function CommandPaletteProvider({ children }: { children: ReactNode }) {
  const [isOpen, setIsOpen] = useState(false);
  const [recentItems, setRecentItems] = useState<RecentItem[]>([]);

  // Load recent items from localStorage on mount
  useEffect(() => {
    try {
      const stored = localStorage.getItem(RECENT_ITEMS_KEY);
      if (stored) {
        const items = JSON.parse(stored).map((item: RecentItem) => ({
          ...item,
          visitedAt: new Date(item.visitedAt),
        }));
        setRecentItems(items);
      }
    } catch (error) {
      console.error("Failed to load recent items:", error);
    }
  }, []);

  // Save recent items to localStorage when they change
  useEffect(() => {
    try {
      localStorage.setItem(RECENT_ITEMS_KEY, JSON.stringify(recentItems));
    } catch (error) {
      console.error("Failed to save recent items:", error);
    }
  }, [recentItems]);

  const open = useCallback(() => setIsOpen(true), []);
  const close = useCallback(() => setIsOpen(false), []);
  const toggle = useCallback(() => setIsOpen((prev) => !prev), []);

  const addRecentItem = useCallback((item: Omit<RecentItem, "visitedAt">) => {
    setRecentItems((prev) => {
      // Remove existing item with same id
      const filtered = prev.filter((i) => i.id !== item.id);
      // Add new item at the beginning
      const newItem: RecentItem = { ...item, visitedAt: new Date() };
      const newItems = [newItem, ...filtered].slice(0, MAX_RECENT_ITEMS);
      return newItems;
    });
  }, []);

  const clearRecentItems = useCallback(() => {
    setRecentItems([]);
    localStorage.removeItem(RECENT_ITEMS_KEY);
  }, []);

  // Global keyboard shortcut
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Cmd+K (Mac) or Ctrl+K (Windows)
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        toggle();
      }
      // Escape to close
      if (e.key === "Escape" && isOpen) {
        e.preventDefault();
        close();
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, toggle, close]);

  return (
    <CommandPaletteContext.Provider
      value={{
        isOpen,
        open,
        close,
        toggle,
        recentItems,
        addRecentItem,
        clearRecentItems,
      }}
    >
      {children}
    </CommandPaletteContext.Provider>
  );
}

export function useCommandPalette() {
  const context = useContext(CommandPaletteContext);
  if (context === undefined) {
    throw new Error(
      "useCommandPalette must be used within a CommandPaletteProvider"
    );
  }
  return context;
}
