import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import Link from "next/link";
import "./globals.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "SuperTim — Screening Pelamar Kerja | Inpack Solution",
  description:
    "SuperTim: dashboard eksekutif, data pelamar, dan screening Tes WA untuk Inpack Solution.",
};

const NAV = [
  { href: "/", label: "Dashboard Eksekutif" },
  { href: "/pelamar", label: "Data Pelamar" },
  { href: "/screening", label: "Screening" },
];

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="id" className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}>
      <body className="min-h-full bg-ivory text-charcoal">
        <header className="border-b border-line bg-white/80 backdrop-blur">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-4 px-4 py-4">
            <Link href="/" className="mr-2">
              <span className="block text-xl font-bold tracking-tight">
                SuperTim <span className="text-gold">•</span>
              </span>
              <span className="block text-xs font-medium text-muted">Inpack Solution — Screening Pelamar Kerja</span>
            </Link>
            <nav className="flex flex-wrap gap-1" aria-label="Menu utama">
              {NAV.map((n) => (
                <Link
                  key={n.href}
                  href={n.href}
                  className="rounded-full px-4 py-2 text-sm font-semibold text-charcoal hover:bg-cream"
                >
                  {n.label}
                </Link>
              ))}
            </nav>
            <span className="ml-auto rounded-full border border-gold-light bg-cream px-3 py-1 text-xs font-semibold text-gold">
              Admin: Ifa
            </span>
          </div>
        </header>
        <main className="mx-auto w-full max-w-6xl px-4 py-8">{children}</main>
        <footer className="mx-auto w-full max-w-6xl px-4 pb-8 text-xs text-muted">
          SuperTim — data dari Google Form “Lamaran Inpack Solution - SuperTim” → Sheet
          “SuperTim - Lamaran Inpack Solution”. WA Bisnis: +62 896-7171-2020.
        </footer>
      </body>
    </html>
  );
}
