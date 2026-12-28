import { Suspense } from "react";
import { ComposeForm } from "@/components/ComposeForm";

export default function SusunSuratPage() {
  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h1 className="text-2xl font-bold tracking-tight text-zinc-50">
          Unggah Produk Administrasi
        </h1>
        <p className="text-sm text-zinc-400">
          Siapkan draf surat atau produk administrasi dari template di Drive
          biro/direktorat masing-masing, lalu kirim tautan Google Docs-nya agar
          langsung masuk ke antrean Biro KSA.
        </p>
      </div>

      <Suspense
        fallback={
          <div className="rounded-xl border border-zinc-800 bg-[var(--card-bg)] p-8 text-center text-sm text-zinc-400">
            Memuat formulir pengajuan...
          </div>
        }
      >
        <ComposeForm />
      </Suspense>
    </div>
  );
}
