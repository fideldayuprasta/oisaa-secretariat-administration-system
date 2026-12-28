import type { Metadata } from "next";
import { AppShell } from "@/components/AppShell";
import { SubmissionsProvider } from "@/components/SubmissionsProvider";
import { APP_INFO } from "@/lib/constants";
import "./globals.css";

export const metadata: Metadata = {
  title: `${APP_INFO.title} — ${APP_INFO.organization} ${APP_INFO.period}`,
  description:
    "Sistem Pengajuan Produk Administrasi PPI Dunia periode 2026/2027 — Biro Kajian Surat dan Administrasi (KSA).",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id">
      <body className="font-sans antialiased">
        <SubmissionsProvider>
          <AppShell>{children}</AppShell>
        </SubmissionsProvider>
      </body>
    </html>
  );
}
