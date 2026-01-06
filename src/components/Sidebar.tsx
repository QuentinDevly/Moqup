"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ThemeToggle } from "./ThemeToggle";

interface SidebarProps {
  workspaceName?: string;
}

export default function Sidebar({ workspaceName = "Moqup" }: SidebarProps) {
  const pathname = usePathname();

  const navItems = [
    {
      href: "/dashboard",
      label: "Projets",
      icon: (
        <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5">
          <rect x="3" y="4" width="14" height="12" rx="2" />
          <path d="M3 8h14" />
        </svg>
      ),
    },
    {
      href: "/clients",
      label: "Clients",
      icon: (
        <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5">
          <circle cx="10" cy="6" r="3" />
          <path d="M4 18c0-3 3-5.5 6-5.5s6 2.5 6 5.5" />
        </svg>
      ),
    },
    {
      href: "/analytics",
      label: "Analytics",
      icon: (
        <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5">
          <path d="M3 17l4-6 3.5 4 6.5-8" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      ),
    },
    {
      href: "/team",
      label: "Équipe",
      icon: (
        <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5">
          <circle cx="7" cy="6" r="2.5" />
          <circle cx="14" cy="6" r="2.5" />
          <path d="M2 16c0-2.5 2-4 5-4 1.5 0 2.5.3 3.5 1M11 16c0-2.5 2-4 5-4" />
        </svg>
      ),
    },
  ];

  const bottomItems = [
    {
      href: "/settings",
      label: "Paramètres",
      icon: (
        <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5">
          <circle cx="10" cy="10" r="2.5" />
          <path d="M10 2v2.5M10 15.5V18M2 10h2.5M15.5 10H18M4.22 4.22l1.77 1.77M13.99 13.99l1.77 1.77M4.22 15.78l1.77-1.77M13.99 6.01l1.77-1.77" />
        </svg>
      ),
    },
  ];

  const isActive = (href: string) => {
    if (href === "/dashboard") {
      return pathname === "/dashboard" || pathname.startsWith("/projects");
    }
    return pathname.startsWith(href);
  };

  return (
    <aside className="fixed left-0 top-0 bottom-0 w-[72px] bg-white/[0.03] backdrop-blur-xl border-r border-white/[0.06] flex flex-col items-center py-6 z-50">
      {/* Logo */}
      <Link href="/dashboard" className="mb-8">
        <div className="w-10 h-10 rounded-xl bg-orange flex items-center justify-center">
          <span className="text-white font-bold text-lg">M</span>
        </div>
      </Link>

      {/* Navigation principale */}
      <nav className="flex-1 flex flex-col items-center gap-2">
        {navItems.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className={`group relative w-11 h-11 rounded-xl flex items-center justify-center transition-all duration-200 ${
              isActive(item.href)
                ? "bg-orange text-white shadow-lg shadow-orange/30"
                : "text-text-muted hover:text-text hover:bg-white/5"
            }`}
            title={item.label}
          >
            {item.icon}
            {/* Tooltip */}
            <span className="absolute left-full ml-3 px-2.5 py-1.5 bg-bg-card border border-white/10 rounded-lg text-sm font-medium whitespace-nowrap opacity-0 pointer-events-none group-hover:opacity-100 transition-opacity">
              {item.label}
            </span>
          </Link>
        ))}
      </nav>

      {/* Bottom section */}
      <div className="flex flex-col items-center gap-2">
        {bottomItems.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className={`group relative w-11 h-11 rounded-xl flex items-center justify-center transition-all duration-200 ${
              isActive(item.href)
                ? "bg-orange text-white shadow-lg shadow-orange/30"
                : "text-text-muted hover:text-text hover:bg-white/5"
            }`}
            title={item.label}
          >
            {item.icon}
            <span className="absolute left-full ml-3 px-2.5 py-1.5 bg-bg-card border border-white/10 rounded-lg text-sm font-medium whitespace-nowrap opacity-0 pointer-events-none group-hover:opacity-100 transition-opacity">
              {item.label}
            </span>
          </Link>
        ))}

        {/* Theme toggle */}
        <div className="mt-2">
          <ThemeToggle />
        </div>

        {/* Logout */}
        <form action="/auth/signout" method="post">
          <button
            type="submit"
            className="group relative w-11 h-11 rounded-xl flex items-center justify-center text-text-muted hover:text-text hover:bg-white/5 transition-all duration-200"
            title="Déconnexion"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
              <polyline points="16 17 21 12 16 7" />
              <line x1="21" y1="12" x2="9" y2="12" />
            </svg>
            <span className="absolute left-full ml-3 px-2.5 py-1.5 bg-bg-card border border-white/10 rounded-lg text-sm font-medium whitespace-nowrap opacity-0 pointer-events-none group-hover:opacity-100 transition-opacity">
              Déconnexion
            </span>
          </button>
        </form>
      </div>
    </aside>
  );
}
