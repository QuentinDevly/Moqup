"use client";

import { CommandPaletteProvider } from "@/contexts/CommandPaletteContext";
import { KeyboardProvider } from "@/contexts/KeyboardContext";
import CommandPalette from "@/components/CommandPalette";
import KeyboardShortcutsModal from "@/components/KeyboardShortcutsModal";
import Sidebar from "@/components/Sidebar";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <CommandPaletteProvider>
      <KeyboardProvider>
        <div className="min-h-screen bg-bg relative">
          {/* Strong ambient orange glow on dark background */}
          <div className="fixed inset-0 pointer-events-none overflow-hidden">
            <div className="absolute -top-[100px] -right-[100px] w-[700px] h-[700px] rounded-full bg-orange/[0.15] blur-[150px]" />
            <div className="absolute top-[40%] -left-[150px] w-[600px] h-[600px] rounded-full bg-orange/[0.12] blur-[130px]" />
            <div className="absolute -bottom-[100px] right-[10%] w-[500px] h-[500px] rounded-full bg-orange/[0.10] blur-[120px]" />
          </div>

          {/* Sidebar */}
          <Sidebar />

          {/* Main content with left padding for sidebar */}
          <div className="pl-[72px] relative">
            {children}
          </div>
        </div>
        <CommandPalette />
        <KeyboardShortcutsModal />
      </KeyboardProvider>
    </CommandPaletteProvider>
  );
}
