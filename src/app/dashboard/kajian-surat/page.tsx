import { RoleDashboard } from "@/components/RoleDashboard";

export default function DashboardKajianSuratPage() {
  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h1 className="text-2xl font-bold tracking-tight text-zinc-50">
          Dashboard KSA — Kajian Surat &amp; Tata Kelola Naskah
        </h1>
        <p className="text-sm text-zinc-400">
          Verifikasi tautan draf Google Docs, input nomor surat manual, upload
          link PDF final, serta pengelolaan status &amp; SLA (6 PIC).
        </p>
      </div>

      <RoleDashboard role="ksa_kajian" />
    </div>
  );
}
