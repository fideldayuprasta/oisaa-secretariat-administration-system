import { RoleDashboard } from "@/components/RoleDashboard";

export default function DashboardSekjenSekekPage() {
  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h1 className="text-2xl font-bold tracking-tight text-zinc-50">
          Dashboard Sekjen dan Sekretaris Eksekutif
        </h1>
        <p className="text-sm text-zinc-400">
          Pemantauan seluruh produk administrasi dari 12 biro/direktorat beserta
          akses tautan draf Google Docs dan PDF final.
        </p>
      </div>

      <RoleDashboard role="sekjen_sekek" />
    </div>
  );
}
