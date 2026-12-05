"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";

const NAV = [
  {
    href: "/",
    label: "Dashboard Eksekutif",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-5 w-5 shrink-0" aria-hidden>
        <rect x="3" y="3" width="7" height="9" rx="1.5" />
        <rect x="14" y="3" width="7" height="5" rx="1.5" />
        <rect x="14" y="12" width="7" height="9" rx="1.5" />
        <rect x="3" y="16" width="7" height="5" rx="1.5" />
      </svg>
    ),
  },
  {
    href: "/pelamar",
    label: "Data Pelamar",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-5 w-5 shrink-0" aria-hidden>
        <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
        <circle cx="9" cy="7" r="4" />
        <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
        <path d="M16 3.13a4 4 0 0 1 0 7.75" />
      </svg>
    ),
  },
  {
    href: "/screening",
    label: "Screening",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-5 w-5 shrink-0" aria-hidden>
        <path d="M9 11l3 3L22 4" />
        <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" />
      </svg>
    ),
  },
];

function isActive(pathname: string, href: string) {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}

function NavLinks({ pathname, collapsed, onNavigate }: { pathname: string; collapsed?: boolean; onNavigate?: () => void }) {
  return (
    <nav className="flex flex-col gap-1 px-3" aria-label="Menu utama">
      {NAV.map((n) => {
        const active = isActive(pathname, n.href);
        return (
          <Link
            key={n.href}
            href={n.href}
            onClick={onNavigate}
            title={n.label}
            className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition ${
              active
                ? "bg-blue-800 text-white shadow-[0_2px_8px_rgba(0,0,0,0.35)]"
                : "text-blue-100 hover:bg-blue-900/60 hover:text-white"
            } ${collapsed ? "justify-center px-2" : ""}`}
          >
            {n.icon}
            {!collapsed && <span>{n.label}</span>}
          </Link>
        );
      })}
    </nav>
  );
}

/**
 * usePathname() tidak bisa dipakai langsung di layout saat prerender
 * (Next.js 16 + cacheComponents): dibungkus Suspense supaya shell statis
 * tetap bisa diprerender dan menu aktif muncul setelah streaming.
 */
function NavLinksLive({ collapsed, onNavigate }: { collapsed?: boolean; onNavigate?: () => void }) {
  const pathname = usePathname();
  return <NavLinks pathname={pathname} collapsed={collapsed} onNavigate={onNavigate} />;
}

function NavLinksSuspense({ collapsed, onNavigate }: { collapsed?: boolean; onNavigate?: () => void }) {
  return (
    <Suspense fallback={<NavLinks pathname="" collapsed={collapsed} onNavigate={onNavigate} />}>
      <NavLinksLive collapsed={collapsed} onNavigate={onNavigate} />
    </Suspense>
  );
}

function BrandRow({ collapsed }: { collapsed?: boolean }) {
  return (
    <Link href="/" className={`flex items-center gap-3 px-4 py-4 ${collapsed ? "justify-center px-2" : ""}`}>
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-xl font-bold text-[#0a0f38]">
        S
      </span>
      {!collapsed && (
        <span>
          <span className="block text-base font-bold tracking-tight text-white">SuperTim</span>
          <span className="block text-xs text-blue-200">Inpack Solution</span>
        </span>
      )}
    </Link>
  );
}

function SidebarFooter({ collapsed }: { collapsed?: boolean }) {
  if (collapsed) {
    return (
      <div className="border-t border-blue-900/60 px-2 py-3 text-center">
        <img src="/logo-rancang-alur.png" alt="Rancang Alur" className="mx-auto h-6 w-auto" />
      </div>
    );
  }
  return (
    <div className="border-t border-blue-900/60 px-4 py-3">
      <div className="flex items-center gap-1.5">
        <span className="text-[11px] text-blue-200">by</span>
        <img src="/logo-rancang-alur.png" alt="Rancang Alur" className="h-6 w-auto" />
        <span className="text-xs font-bold tracking-wide text-white">Rancang Alur</span>
      </div>
    </div>
  );
}

export default function AppShell({ children }: { children: React.ReactNode }) {
  const [collapsed, setCollapsed] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);

  return (
    <div className="min-h-full">
      {/* Sidebar desktop — gradien navy seperti ERP 4 Pilar / OperationKu */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 hidden flex-col bg-gradient-to-b from-[#0a0f38] to-[#141a52] transition-all lg:flex ${
          collapsed ? "w-20" : "w-64"
        }`}
      >
        <BrandRow collapsed={collapsed} />
        <div className="border-t border-blue-900/60" />
        <div className="mt-3 flex-1 overflow-y-auto">
          <NavLinksSuspense collapsed={collapsed} />
          {!collapsed && (
            <div className="mx-3 mt-4 rounded-xl border border-blue-800/60 bg-blue-950/70 px-3 py-2 text-xs font-semibold text-blue-100">
              Masuk sebagai: Ifa (Admin)
            </div>
          )}
        </div>
        <button
          type="button"
          onClick={() => setCollapsed((c) => !c)}
          className="mx-3 mb-2 rounded-lg px-2 py-2 text-xs font-semibold text-blue-200 hover:bg-blue-900/60 hover:text-white"
          aria-label={collapsed ? "Perlebar menu" : "Ciutkan menu"}
        >
          {collapsed ? "»" : "« Ciutkan menu"}
        </button>
        <SidebarFooter collapsed={collapsed} />
      </aside>

      {/* Drawer HP */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-[#0a0f38]/60" onClick={() => setDrawerOpen(false)} aria-hidden />
          <aside className="absolute inset-y-0 left-0 flex w-72 flex-col bg-gradient-to-b from-[#0a0f38] to-[#141a52]">
            <BrandRow />
            <div className="border-t border-blue-900/60" />
            <div className="mt-3 flex-1 overflow-y-auto">
              <NavLinksSuspense onNavigate={() => setDrawerOpen(false)} />
              <div className="mx-3 mt-4 rounded-xl border border-blue-800/60 bg-blue-950/70 px-3 py-2 text-xs font-semibold text-blue-100">
                Masuk sebagai: Ifa (Admin)
              </div>
            </div>
            <SidebarFooter />
          </aside>
        </div>
      )}

      {/* Bar atas HP */}
      <header className="sticky top-0 z-40 flex items-center gap-3 border-b border-slate-200 bg-white/95 px-4 py-3 backdrop-blur lg:hidden">
        <button
          type="button"
          onClick={() => setDrawerOpen(true)}
          className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-bold text-slate-700"
          aria-label="Buka menu"
        >
          ☰
        </button>
        <div className="min-w-0">
          <p className="truncate text-base font-bold text-[#0a0f38]">SuperTim</p>
          <p className="truncate text-xs text-slate-500">Inpack Solution — Screening Pelamar Kerja</p>
        </div>
        <span className="ml-auto shrink-0 rounded-full bg-blue-800 px-3 py-1 text-xs font-semibold text-white">
          Admin: Ifa
        </span>
      </header>

      {/* Konten */}
      <div className={`transition-all ${collapsed ? "lg:pl-20" : "lg:pl-64"}`}>
        <main className="mx-auto w-full max-w-6xl px-4 py-8">{children}</main>
        <footer className="mx-auto w-full max-w-6xl px-4 pb-8 text-xs text-slate-500">
          <p>
            SuperTim — data dari Google Form “Lamaran Inpack Solution - SuperTim” → Sheet
            “SuperTim - Lamaran Inpack Solution”. WA Bisnis: +62 896-7171-2020.
          </p>
          <p className="mt-2 flex items-center gap-1.5">
            <span>by</span>
            <img src="/logo-rancang-alur.png" alt="Rancang Alur" className="h-4 w-auto" />
            <span className="font-semibold text-slate-600">Rancang Alur</span>
          </p>
        </footer>
      </div>
    </div>
  );
}
