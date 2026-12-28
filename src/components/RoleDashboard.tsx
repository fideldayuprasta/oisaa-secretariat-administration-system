"use client";

import { useMemo, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  CheckCircle2,
  ExternalLink,
  Info,
  Link2,
  Lock,
  PauseCircle,
  RotateCcw,
  Search,
  UserCheck,
} from "lucide-react";
import { PIC_SLOTS, PRODUCT_CATALOG, ROLE_METAS, STATUS_META } from "@/lib/constants";
import { useSubmissions } from "@/components/SubmissionsProvider";
import {
  formatDateTime,
  pauseSlaForMajorRevision,
  resolveStatusHistory,
} from "@/lib/sla";
import { SlaBadge } from "@/components/SlaBadge";
import { StatusBadge } from "@/components/StatusBadge";
import {
  SubmissionTable,
  compareSubmissions,
  type SortDirection,
} from "@/components/SubmissionTable";
import type { SubmissionRecord, SubmissionStatus } from "@/types/administration";

export type DashboardRole =
  | "ksa_kajian"
  | "kabiro_wakabiro"
  | "sekjen_sekek";

type KsaSortColumn = "perihal" | "nomor" | "pdf" | "status" | "sla" | "terbaru";

const KSA_STATUS_OPTIONS: SubmissionStatus[] = [
  "menunggu_kajian",
  "lolos_kajian_ttd",
  "revisi_mayor",
  "revisi_diajukan",
  "terbit",
];

function isValidHttpUrl(value: string): boolean {
  try {
    const parsed = new URL(value);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

export function RoleDashboard({
  role = "ksa_kajian",
}: {
  role?: DashboardRole;
}) {
  const { submissions: records, updateSubmission } = useSubmissions();
  const [manualNumberDrafts, setManualNumberDrafts] = useState<
    Record<string, string>
  >({});
  const [pdfLinkDrafts, setPdfLinkDrafts] = useState<Record<string, string>>(
    {}
  );
  const [query, setQuery] = useState("");
  const [productFilter, setProductFilter] = useState<string>("semua");
  const [statusFilter, setStatusFilter] = useState<SubmissionStatus | "semua">(
    "semua"
  );
  const [ksaSortColumn, setKsaSortColumn] = useState<KsaSortColumn>("terbaru");
  const [ksaSortDir, setKsaSortDir] = useState<SortDirection>("desc");
  const [notice, setNotice] = useState<string | null>(null);

  const suratProducts = useMemo(
    () => PRODUCT_CATALOG.filter((p) => p.category === "surat_notula"),
    []
  );
  const umumProducts = useMemo(
    () => PRODUCT_CATALOG.filter((p) => p.category === "umum"),
    []
  );

  const filteredKsaRecords = useMemo(() => {
    const q = query.trim().toLowerCase();
    return records
      .filter((item) => {
        if (statusFilter !== "semua" && item.status !== statusFilter) {
          return false;
        }
        if (productFilter !== "semua" && item.productId !== productFilter) {
          return false;
        }
        if (!q) return true;
        return (
          item.subject.toLowerCase().includes(q) ||
          item.productName.toLowerCase().includes(q) ||
          item.unitName.toLowerCase().includes(q) ||
          item.requesterName.toLowerCase().includes(q) ||
          (item.manualNumber ?? "").toLowerCase().includes(q)
        );
      })
      .sort((a: SubmissionRecord, b: SubmissionRecord) => {
        const factor = ksaSortDir === "asc" ? 1 : -1;
        switch (ksaSortColumn) {
          case "terbaru":
            return compareSubmissions(a, b, "riwayat", ksaSortDir, "beranda");
          case "perihal":
            return compareSubmissions(a, b, "perihal", ksaSortDir, "beranda");
          case "nomor":
            return compareSubmissions(a, b, "nomor", ksaSortDir, "beranda");
          case "pdf":
            return compareSubmissions(a, b, "aksi", ksaSortDir, "beranda");
          case "status": {
            const diff =
              KSA_STATUS_OPTIONS.indexOf(a.status) -
              KSA_STATUS_OPTIONS.indexOf(b.status);
            return diff !== 0
              ? diff * factor
              : compareSubmissions(a, b, "riwayat", "desc", "beranda");
          }
          case "sla": {
            const diff =
              new Date(a.sla.due_at).getTime() -
              new Date(b.sla.due_at).getTime();
            return diff !== 0
              ? diff * factor
              : compareSubmissions(a, b, "riwayat", "desc", "beranda");
          }
        }
      });
  }, [ksaSortColumn, ksaSortDir, productFilter, query, records, statusFilter]);

  const handleKsaSort = (col: KsaSortColumn) => {
    if (ksaSortColumn === col) {
      setKsaSortDir((prev) => (prev === "desc" ? "asc" : "desc"));
      return;
    }
    setKsaSortColumn(col);
    setKsaSortDir(col === "terbaru" || col === "pdf" ? "desc" : "asc");
  };

  const renderKsaSortHeader = (
    label: string,
    col: KsaSortColumn,
    alignRight = false
  ) => {
    const isActive = ksaSortColumn === col;
    const ariaSort = isActive
      ? ksaSortDir === "asc"
        ? "ascending"
        : "descending"
      : "none";
    return (
      <th
        aria-sort={ariaSort}
        className={`px-4 py-3 ${alignRight ? "text-right" : ""}`}
      >
        <button
          type="button"
          onClick={() => handleKsaSort(col)}
          className={`inline-flex items-center gap-1 uppercase tracking-wider font-semibold hover:text-zinc-50 transition-colors cursor-pointer ${
            isActive ? "text-red-400" : "text-zinc-400"
          } ${alignRight ? "flex-row-reverse" : ""}`}
          title={`Urutkan berdasarkan ${label}`}
        >
          <span>{label}</span>
          {isActive ? (
            ksaSortDir === "asc" ? (
              <ArrowUp className="h-3.5 w-3.5 shrink-0" />
            ) : (
              <ArrowDown className="h-3.5 w-3.5 shrink-0" />
            )
          ) : (
            <ArrowUpDown className="h-3.5 w-3.5 shrink-0 opacity-50" />
          )}
        </button>
      </th>
    );
  };

  const activeRoleMeta = useMemo(
    () => ROLE_METAS.find((r) => r.id === role) ?? ROLE_METAS[1],
    [role]
  );

  const kajianPics = useMemo(
    () => PIC_SLOTS.filter((slot) => slot.division === "kajian_surat"),
    []
  );

  const saveManualNumber = (id: string) => {
    const raw = (manualNumberDrafts[id] ?? "").trim();
    if (!raw) {
      setNotice("Masukkan nomor surat manual terlebih dahulu.");
      return;
    }
    updateSubmission(id, (rec) => ({
      ...rec,
      manualNumber: raw,
      updatedAt: new Date().toISOString(),
    }));
    setNotice(`Nomor surat "${raw}" berhasil disimpan.`);
  };

  const savePdfLink = (id: string) => {
    const target = records.find((r) => r.id === id);
    const currentUrl =
      target?.finalPdf?.downloadUrl.startsWith("http")
        ? target.finalPdf.downloadUrl
        : "";
    const raw = (pdfLinkDrafts[id] ?? currentUrl).trim();
    if (!raw) {
      setNotice("Masukkan link PDF terlebih dahulu.");
      return;
    }
    if (!isValidHttpUrl(raw)) {
      setNotice("Link PDF harus berupa URL valid (diawali https://...).");
      return;
    }

    const now = new Date().toISOString();
    updateSubmission(id, (rec) => {
      const safeBase = (rec.manualNumber ?? rec.id).replace(
        /[^a-zA-Z0-9-]/g,
        "-"
      );
      return {
        ...rec,
        updatedAt: now,
        finalPdf: {
          fileName: `${safeBase}-Final-KSA.pdf`,
          fileSizeKb: 0,
          uploadedAt: now,
          uploadedBy: "PIC Kajian Surat",
          downloadUrl: raw,
        },
      };
    });
    setNotice(
      'Link PDF berhasil disimpan. Status "Terbit" kini dapat dipilih dan tombol Download PDF di Beranda telah aktif.'
    );
  };

  const changeStatusKsa = (id: string, nextStatus: SubmissionStatus) => {
    const target = records.find((r) => r.id === id);
    if (!target) return;

    if (nextStatus === "terbit" && !target.finalPdf) {
      setNotice(
        'Status "Terbit" terkunci. Unggah Link PDF terlebih dahulu sebelum memilih Terbit.'
      );
      return;
    }

    const now = new Date().toISOString();
    updateSubmission(id, (rec) => {
      const nextHistory = [
        ...resolveStatusHistory(rec),
        { status: nextStatus, timestamp: now },
      ];
      if (nextStatus === "revisi_mayor") {
        const reason =
          "Diminta Revisi Mayor oleh PIC Kajian Surat. Timer SLA dijeda sampai pemohon mengirim ulang revisi.";
        return {
          ...rec,
          status: nextStatus,
          updatedAt: now,
          revisionNote: reason,
          statusHistory: nextHistory,
          sla: pauseSlaForMajorRevision(rec.sla, reason),
        };
      }
      return {
        ...rec,
        status: nextStatus,
        updatedAt: now,
        statusHistory: nextHistory,
      };
    });

    setNotice(
      nextStatus === "revisi_mayor"
        ? "Status pengajuan diubah ke Revisi Mayor. Perhitungan waktu layanan (SLA) dijeda sementara."
        : `Status pengajuan diperbarui menjadi "${STATUS_META[nextStatus].label}".`
    );
  };

  return (
    <div className="space-y-6">
      <div className="rounded-xl bg-[var(--card-bg)] border border-zinc-800 px-5 py-4">
        <p className="text-sm font-semibold text-zinc-50">
          {activeRoleMeta.title} — {activeRoleMeta.subtitle}
        </p>
        <p className="text-xs text-zinc-400 mt-0.5">{activeRoleMeta.summary}</p>
      </div>

      {notice && (
        <div className="flex items-start justify-between gap-3 rounded-xl border border-red-900/60 bg-red-950/30 px-4 py-3 text-xs text-zinc-100">
          <div className="flex items-start gap-2">
            <Info className="h-4 w-4 shrink-0 mt-0.5 text-red-400" />
            <span>{notice}</span>
          </div>
          <button
            type="button"
            onClick={() => setNotice(null)}
            className="font-semibold text-red-300 hover:text-zinc-50 hover:underline shrink-0 cursor-pointer"
          >
            Tutup
          </button>
        </div>
      )}

      {/* Slot Kapasitas PIC */}
      {role === "ksa_kajian" && (
        <section className="rounded-xl border border-zinc-800 bg-[var(--card-bg)] p-5 space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1">
            <h3 className="text-sm font-semibold text-zinc-50">
              Kapasitas PIC KSA — Bidang Kajian Surat &amp; Tata Kelola Naskah (6 PIC)
            </h3>
            <span className="text-[11px] text-zinc-500">
              Masing-masing dapat memegang seluruh 12 biro/direktorat
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 lg:grid-cols-3 xl:grid-cols-6">
            {kajianPics.map((slot) => (
              <div
                key={slot.id}
                className="rounded-lg border border-zinc-800 bg-zinc-950 p-3 space-y-1"
              >
                <div className="flex items-center gap-1.5 text-xs font-semibold text-zinc-100">
                  <UserCheck className="h-3.5 w-3.5 text-red-500" />
                  <span>{slot.label}</span>
                </div>
                <p className="text-[11px] text-zinc-400 italic">{slot.name}</p>
                <p className="text-[10px] text-zinc-500">{slot.assignedScope}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      {role === "ksa_kajian" && (
        <section className="rounded-xl border border-zinc-800 bg-[var(--card-bg)] overflow-hidden">
          <div className="px-5 py-4 border-b border-zinc-800 space-y-3">
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-2">
              <div>
                <h3 className="text-sm font-semibold text-zinc-50">
                  Panel Kerja KSA — Kajian Surat &amp; Tata Kelola Naskah
                </h3>
                <p className="text-xs text-zinc-400 mt-0.5">
                  Input nomor surat wajib <strong className="text-zinc-200">manual</strong>. Status{" "}
                  <strong className="text-zinc-200">Terbit</strong> dikunci sampai link PDF diunggah.
                </p>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center flex-wrap gap-2.5">
              <div className="relative flex-1 min-w-[200px] sm:max-w-xs">
                <Search className="h-4 w-4 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Cari nomor, perihal, pemohon..."
                  className="w-full rounded-lg border border-zinc-800 bg-zinc-950 pl-9 pr-3 py-2 text-xs text-zinc-100 placeholder:text-zinc-500 focus:border-red-500 focus:outline-none focus:ring-2 focus:ring-red-500/20"
                />
              </div>

              <select
                value={productFilter}
                onChange={(e) => setProductFilter(e.target.value)}
                className="rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-zinc-100 focus:border-red-500 focus:outline-none focus:ring-2 focus:ring-red-500/20"
                aria-label="Filter jenis surat atau produk"
              >
                <option value="semua">Semua Jenis Surat</option>
                <optgroup label="Surat & Notula">
                  {suratProducts.map((product) => (
                    <option key={product.id} value={product.id}>
                      {product.name}
                    </option>
                  ))}
                </optgroup>
                <optgroup label="Produk Administrasi Umum">
                  {umumProducts.map((product) => (
                    <option key={product.id} value={product.id}>
                      {product.name}
                    </option>
                  ))}
                </optgroup>
              </select>

              <select
                value={statusFilter}
                onChange={(e) =>
                  setStatusFilter(e.target.value as SubmissionStatus | "semua")
                }
                className="rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-zinc-100 focus:border-red-500 focus:outline-none focus:ring-2 focus:ring-red-500/20"
                aria-label="Filter status pengajuan"
              >
                <option value="semua">Semua Status</option>
                {(Object.keys(STATUS_META) as SubmissionStatus[]).map(
                  (statusKey) => (
                    <option key={statusKey} value={statusKey}>
                      {STATUS_META[statusKey].label}
                    </option>
                  )
                )}
              </select>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-zinc-800 text-xs text-left">
              <thead className="bg-zinc-900/60 text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                <tr>
                  {renderKsaSortHeader("Perihal & Google Docs", "perihal")}
                  {renderKsaSortHeader("Nomor Surat", "nomor")}
                  {renderKsaSortHeader("Upload Link PDF", "pdf")}
                  {renderKsaSortHeader("Status & Kunci Terbit", "status")}
                  {renderKsaSortHeader("Jejak Audit SLA", "sla")}
                  {renderKsaSortHeader("Aksi Cepat", "terbaru", true)}
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-800/80">
                {filteredKsaRecords.length === 0 ? (
                  <tr>
                    <td
                      colSpan={6}
                      className="px-4 py-12 text-center text-zinc-500"
                    >
                      Tidak ada pengajuan yang cocok dengan filter pencarian.
                    </td>
                  </tr>
                ) : (
                  filteredKsaRecords.map((rec) => {
                    const terbitLocked = !rec.finalPdf;
                    const existingLink =
                      rec.finalPdf?.downloadUrl.startsWith("http")
                        ? rec.finalPdf.downloadUrl
                        : "";
                    return (
                      <tr
                        key={rec.id}
                        className="align-top hover:bg-zinc-900/40 transition-colors"
                      >
                        <td className="px-4 py-4 max-w-xs">
                          <p className="font-semibold text-zinc-100 leading-snug">
                            {rec.subject}
                          </p>
                          <p className="text-[11px] text-zinc-400 mt-0.5">
                            {rec.productName} • {rec.requesterName} ({rec.requesterPosition})
                          </p>
                          {rec.google_doc_url ? (
                            <a
                              href={rec.google_doc_url}
                              target="_blank"
                              rel="noreferrer"
                              className="mt-1.5 inline-flex items-center gap-1 text-[11px] font-semibold text-red-400 hover:text-red-300 hover:underline"
                            >
                              <ExternalLink className="h-3 w-3" />
                              <span>Buka Draf Google Docs</span>
                            </a>
                          ) : (
                            <span className="text-[11px] text-zinc-500">
                              Tautan draf belum tersedia
                            </span>
                          )}
                        </td>

                        <td className="px-4 py-4 min-w-[200px]">
                          <div className="space-y-1.5">
                            <input
                              type="text"
                              value={
                                manualNumberDrafts[rec.id] ?? rec.manualNumber ?? ""
                              }
                              onChange={(e) =>
                                setManualNumberDrafts((prev) => ({
                                  ...prev,
                                  [rec.id]: e.target.value,
                                }))
                              }
                              placeholder="Contoh: 017/PPID/ADM/XII/2026"
                              className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-2.5 py-1.5 font-mono text-[11px] text-zinc-100 placeholder:text-zinc-600 focus:border-red-500 focus:outline-none focus:ring-2 focus:ring-red-500/20"
                            />
                            <button
                              type="button"
                              onClick={() => saveManualNumber(rec.id)}
                              className="rounded-md bg-zinc-50 px-2.5 py-1 text-[11px] font-semibold text-zinc-950 hover:bg-zinc-200 transition-colors cursor-pointer"
                            >
                              Simpan Nomor
                            </button>
                          </div>
                        </td>

                        <td className="px-4 py-4 min-w-[220px]">
                          <div className="space-y-1.5">
                            <input
                              type="url"
                              value={pdfLinkDrafts[rec.id] ?? existingLink}
                              onChange={(e) =>
                                setPdfLinkDrafts((prev) => ({
                                  ...prev,
                                  [rec.id]: e.target.value,
                                }))
                              }
                              placeholder="https://drive.google.com/..."
                              aria-label={`Link PDF untuk ${rec.id}`}
                              className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-2.5 py-1.5 text-[11px] text-zinc-100 placeholder:text-zinc-600 focus:border-red-500 focus:outline-none focus:ring-2 focus:ring-red-500/20"
                            />
                            <div className="flex flex-wrap items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => savePdfLink(rec.id)}
                                className="inline-flex items-center gap-1 rounded-md border border-zinc-700 bg-zinc-900 px-2.5 py-1 text-[11px] font-semibold text-zinc-100 hover:bg-zinc-800 transition-colors cursor-pointer"
                              >
                                <Link2 className="h-3 w-3" />
                                <span>Upload Link PDF</span>
                              </button>
                              {rec.finalPdf ? (
                                <span className="inline-flex items-center gap-1 rounded-full bg-zinc-50 px-2 py-0.5 text-[10px] font-semibold text-zinc-950">
                                  <CheckCircle2 className="h-3 w-3" />
                                  Tersimpan
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 text-[10px] text-red-400">
                                  <Lock className="h-3 w-3" />
                                  Terbit dikunci
                                </span>
                              )}
                            </div>
                          </div>
                        </td>

                        <td className="px-4 py-4 min-w-[185px] space-y-1.5">
                          <StatusBadge status={rec.status} compact />
                          <select
                            value={rec.status}
                            onChange={(e) =>
                              changeStatusKsa(
                                rec.id,
                                e.target.value as SubmissionStatus
                              )
                            }
                            aria-label={`Ubah status ${rec.id}`}
                            className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-2.5 py-1.5 text-[11px] text-zinc-100 focus:border-red-500 focus:outline-none focus:ring-2 focus:ring-red-500/20"
                          >
                            {KSA_STATUS_OPTIONS.map((statusOption) => {
                              const locked =
                                statusOption === "terbit" && terbitLocked;
                              return (
                                <option
                                  key={statusOption}
                                  value={statusOption}
                                  disabled={locked}
                                >
                                  {STATUS_META[statusOption].shortLabel}
                                  {locked ? " (Kunci: Upload Link PDF)" : ""}
                                </option>
                              );
                            })}
                          </select>
                        </td>

                        <td className="px-4 py-4 min-w-[205px] space-y-1">
                          <SlaBadge sla={rec.sla} />
                          <div className="text-[10px] text-zinc-500 space-y-0.5 pt-1 border-t border-zinc-800/80">
                            <div>Dijeda: {formatDateTime(rec.sla.sla_paused_at)}</div>
                            <div>Dilanjutkan: {formatDateTime(rec.sla.sla_resumed_at)}</div>
                          </div>
                        </td>

                        <td className="px-4 py-4 text-right whitespace-nowrap space-y-1.5">
                          <div>
                            <button
                              type="button"
                              onClick={() => changeStatusKsa(rec.id, "revisi_mayor")}
                              className="inline-flex items-center gap-1 rounded-lg border border-red-900/70 bg-red-950/40 px-2.5 py-1.5 text-[11px] font-semibold text-red-300 hover:bg-red-950/80 transition-colors cursor-pointer"
                            >
                              <PauseCircle className="h-3.5 w-3.5" />
                              <span>Revisi Mayor</span>
                            </button>
                          </div>
                          <div>
                            <button
                              type="button"
                              onClick={() =>
                                changeStatusKsa(rec.id, "lolos_kajian_ttd")
                              }
                              className="inline-flex items-center gap-1 rounded-lg border border-zinc-700 bg-zinc-900 px-2.5 py-1.5 text-[11px] font-semibold text-zinc-100 hover:bg-zinc-800 transition-colors cursor-pointer"
                            >
                              <RotateCcw className="h-3 w-3" />
                              <span>Lolos Kajian</span>
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {role === "kabiro_wakabiro" && <SubmissionTable mode="kabiro" />}

      {role === "sekjen_sekek" && <SubmissionTable mode="sekjen" />}
    </div>
  );
}
