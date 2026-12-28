"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Command,
  FilePlus2,
  Home,
  Moon,
  PanelLeft,
  ShieldCheck,
  Sun,
  UserCheck,
  Users,
  X,
} from "lucide-react";
import { APP_INFO } from "@/lib/constants";

type ThemeMode = "dark" | "light";
const THEME_STORAGE_KEY = "ksa_ppi_theme";

const NAV_ITEMS = [
  { href: "/", label: "Beranda", icon: Home },
  {
    href: "/susun-surat",
    label: "Unggah Produk Administrasi",
    icon: FilePlus2,
  },
  {
    href: "/dashboard/kajian-surat",
    label: "KSA — Kajian Surat",
    icon: UserCheck,
  },
  {
    href: "/dashboard/kabiro-wakabiro",
    label: "Kabiro / Wakabiro KSA",
    icon: ShieldCheck,
  },
  {
    href: "/dashboard/sekjen-sekek",
    label: "Sekjen dan Sekretaris Eksekutif",
    icon: Users,
  },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [desktopSidebarOpen, setDesktopSidebarOpen] = useState(true);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [theme, setTheme] = useState<ThemeMode>("dark");

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
      const initial: ThemeMode = saved === "light" ? "light" : "dark";
      setTheme(initial);
      document.documentElement.dataset.theme = initial;
    } catch {
      document.documentElement.dataset.theme = "dark";
    }
  }, []);

  const toggleTheme = () => {
    const next: ThemeMode = theme === "dark" ? "light" : "dark";
    setTheme(next);
    document.documentElement.dataset.theme = next;
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, next);
    } catch {
      // Abaikan jika penyimpanan lokal dibatasi.
    }
  };

  const currentNav =
    NAV_ITEMS.find((item) =>
      item.href === "/" ? pathname === "/" : pathname.startsWith(item.href)
    ) ?? NAV_ITEMS[0];

  const renderSidebarContent = (isMobile: boolean) => (
    <>
      <div className="px-4 pt-4 pb-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-red-600 text-white shadow-sm shrink-0">
              <Command className="h-4.5 w-4.5" />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-semibold tracking-tight text-zinc-50 truncate">
                {APP_INFO.organization}
              </p>
              <p className="text-xs text-zinc-400 truncate">
                Biro KSA • {APP_INFO.period}
              </p>
            </div>
          </div>
          {isMobile && (
            <button
              type="button"
              onClick={() => setMobileSidebarOpen(false)}
              className="rounded-lg p-1.5 text-zinc-400 hover:bg-zinc-800 hover:text-zinc-50 transition-colors shrink-0"
              aria-label="Tutup menu navigasi"
            >
              <X className="h-4.5 w-4.5" />
            </button>
          )}
        </div>
      </div>

      <nav className="flex-1 px-2.5 py-2 space-y-1" aria-label="Navigasi utama">
        {NAV_ITEMS.map((item) => {
          const isActive =
            item.href === "/"
              ? pathname === "/"
              : pathname.startsWith(item.href);
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => {
                if (isMobile) setMobileSidebarOpen(false);
              }}
              className={`flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm transition-colors ${
                isActive
                  ? "bg-zinc-800 text-zinc-50 font-medium"
                  : "text-zinc-400 hover:bg-zinc-800/60 hover:text-zinc-100"
              }`}
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span className="leading-snug">{item.label}</span>
            </Link>
          );
        })}
      </nav>

      <div className="px-4 py-3.5 border-t border-zinc-800/80">
        <p className="text-xs font-medium text-zinc-200 truncate">
          {APP_INFO.title}
        </p>
        <p className="text-[11px] text-zinc-500 truncate mt-0.5">
          Periode {APP_INFO.period}
        </p>
      </div>
    </>
  );

  return (
    <div className="min-h-screen bg-[var(--app-bg)] text-zinc-100 flex">
      {/* Inset Sidebar Desktop */}
      {desktopSidebarOpen && (
        <div className="hidden lg:block pl-3 py-3 shrink-0">
          <aside
            className="w-60 h-[calc(100vh-1.5rem)] sticky top-3 rounded-2xl bg-[var(--sidebar-bg)] border border-zinc-800 flex flex-col overflow-y-auto"
            aria-label="Sidebar navigasi"
          >
            {renderSidebarContent(false)}
          </aside>
        </div>
      )}

      {/* Drawer Sidebar Mobile */}
      {mobileSidebarOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-[1px]"
            onClick={() => setMobileSidebarOpen(false)}
            aria-hidden="true"
          />
          <aside
            className="relative z-10 m-2.5 flex w-64 max-w-[85vw] flex-col rounded-2xl bg-[var(--sidebar-bg)] text-zinc-100 shadow-2xl border border-zinc-800"
            aria-label="Sidebar navigasi seluler"
          >
            {renderSidebarContent(true)}
          </aside>
        </div>
      )}

      {/* Area Konten Utama */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 bg-[var(--app-bg)]/90 backdrop-blur border-b border-zinc-800/80">
          <div className="flex items-center justify-between gap-4 px-4 sm:px-6 lg:px-8 h-14">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => {
                  if (window.innerWidth >= 1024) {
                    setDesktopSidebarOpen((prev) => !prev);
                  } else {
                    setMobileSidebarOpen((prev) => !prev);
                  }
                }}
                className="rounded-md p-1.5 text-zinc-400 hover:bg-zinc-900 hover:text-zinc-50 transition-colors shrink-0 cursor-pointer"
                aria-label="Buka atau tutup sidebar"
              >
                <PanelLeft className="h-4.5 w-4.5" />
              </button>
              <span className="h-4 w-px bg-zinc-800 shrink-0" aria-hidden="true" />
              <p className="text-sm font-medium text-zinc-300 truncate">
                {currentNav.label}
              </p>
            </div>

            <div className="flex items-center gap-2.5 shrink-0">
              <span className="hidden sm:inline-flex items-center rounded-full bg-zinc-900 px-2.5 py-1 text-[11px] font-medium text-zinc-300 border border-zinc-800">
                Mode Kerangka v1 (Dummy Data)
              </span>
              <Link
                href="/susun-surat"
                className="inline-flex items-center gap-1.5 rounded-lg bg-red-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-red-500 transition-colors"
              >
                <FilePlus2 className="h-3.5 w-3.5" />
                <span>Unggah Produk Administrasi</span>
              </Link>
              <button
                type="button"
                onClick={toggleTheme}
                title={
                  theme === "dark"
                    ? "Beralih ke mode terang"
                    : "Beralih ke mode gelap"
                }
                aria-label={
                  theme === "dark"
                    ? "Beralih ke mode terang"
                    : "Beralih ke mode gelap"
                }
                className="flex h-8 w-8 items-center justify-center rounded-full border border-zinc-800 bg-[var(--card-bg)] text-zinc-400 hover:bg-zinc-900 hover:text-zinc-50 transition-colors cursor-pointer shrink-0"
              >
                {theme === "dark" ? (
                  <Moon className="h-4 w-4" />
                ) : (
                  <Sun className="h-4 w-4" />
                )}
              </button>
            </div>
          </div>
        </header>

        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-6 lg:py-8 max-w-7xl w-full mx-auto">
          {children}
        </main>

        <footer className="border-t border-zinc-800/80 bg-[var(--app-bg)] px-4 sm:px-6 lg:px-8 py-4 text-xs text-zinc-500">
          <div className="max-w-7xl mx-auto flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <span>
              {APP_INFO.organization} ({APP_INFO.period}) — SOP Pengajuan Produk
              Administrasi.
            </span>
            <span>Biro Kajian Surat dan Administrasi (KSA) — PPI Dunia</span>
          </div>
        </footer>
      </div>
    </div>
  );
}
