import { RoleDashboard } from "@/components/RoleDashboard";

export default function DashboardKabiroWakabiroPage() {
  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h1 className="text-2xl font-bold tracking-tight text-zinc-50">
          Dashboard Kabiro / Wakabiro KSA
        </h1>
        <p className="text-sm text-zinc-400">
          Pemantauan seluruh produk administrasi dari 12 biro/direktorat beserta
          akses langsung tautan draf Google Docs.
        </p>
      </div>

      <RoleDashboard role="kabiro_wakabiro" />
    </div>
  );
}
