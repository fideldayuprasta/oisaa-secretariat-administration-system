"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  ChevronDown,
  ChevronUp,
  Download,
  ExternalLink,
  EyeOff,
  FileText,
  Info,
  Lock,
  Search,
} from "lucide-react";
import { StatusBadge } from "@/components/StatusBadge";
import { useSubmissions } from "@/components/SubmissionsProvider";
import { ORGANIZATION_UNITS, PRODUCT_CATALOG, STATUS_META } from "@/lib/constants";
import { formatDateTime, resolveStatusHistory } from "@/lib/sla";
import type { SubmissionRecord, SubmissionStatus } from "@/types/administration";

export type SubmissionTableMode = "beranda" | "kabiro" | "sekjen";
export type SortColumn =
  | "nomor"
  | "pemohon"
  | "unit"
  | "perihal"
  | "riwayat"
  | "aksi";
export type SortDirection = "asc" | "desc";

function toDirectDownloadUrl(url: string): string {
  const driveMatch = url.match(/drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]+)/);
  if (driveMatch) {
    return `https://drive.google.com/uc?export=download&id=${driveMatch[1]}`;
  }
  return url;
}

function compareByNewest(a: SubmissionRecord, b: SubmissionRecord): number {
  const timeDiff =
    new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime();
  if (timeDiff !== 0) return timeDiff;
  return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
}

export function compareSubmissions(
  a: SubmissionRecord,
  b: SubmissionRecord,
  column: SortColumn,
  direction: SortDirection,
  mode: SubmissionTableMode
): number {
  const factor = direction === "asc" ? 1 : -1;

  switch (column) {
    case "riwayat": {
      const diff =
        new Date(a.submittedAt).getTime() - new Date(b.submittedAt).getTime();
      if (diff !== 0) return diff * factor;
      return (
        (new Date(a.updatedAt).getTime() - new Date(b.updatedAt).getTime()) *
        factor
      );
    }
    case "nomor": {
      if (!a.manualNumber && !b.manualNumber) return compareByNewest(a, b);
      // Pengajuan belum bernomor selalu diletakkan di bawah agar urutan nomor tetap rapi.
      if (!a.manualNumber) return 1;
      if (!b.manualNumber) return -1;
      const diff = a.manualNumber.localeCompare(b.manualNumber, "id-ID", {
        numeric: true,
      });
      return diff !== 0 ? diff * factor : compareByNewest(a, b);
    }
    case "pemohon": {
      const diff = a.requesterName.localeCompare(b.requesterName, "id-ID");
      return diff !== 0 ? diff * factor : compareByNewest(a, b);
    }
    case "unit": {
      const diff = a.unitName.localeCompare(b.unitName, "id-ID");
      return diff !== 0 ? diff * factor : compareByNewest(a, b);
    }
    case "perihal": {
      const diff = a.subject.localeCompare(b.subject, "id-ID");
      return diff !== 0 ? diff * factor : compareByNewest(a, b);
    }
    case "aksi": {
      const score = (rec: SubmissionRecord) => {
        if (mode === "beranda") return rec.finalPdf ? 1 : 0;
        if (mode === "kabiro") return rec.google_doc_url ? 1 : 0;
        return (rec.google_doc_url ? 1 : 0) + (rec.finalPdf ? 2 : 0);
      };
      const diff = score(a) - score(b);
      return diff !== 0 ? diff * factor : compareByNewest(a, b);
    }
  }
}

export function SubmissionTable({
  mode = "beranda",
}: {
  mode?: SubmissionTableMode;
}) {
  const { submissions, activeUnitId } = useSubmissions();
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<SubmissionStatus | "semua">("semua");
  const [hiddenStatuses, setHiddenStatuses] = useState<SubmissionStatus[]>([]);
  const [hideMenuOpen, setHideMenuOpen] = useState(false);
  const hideMenuRef = useRef<HTMLDivElement | null>(null);
  const [productFilter, setProductFilter] = useState<string>("semua");
  const [sortColumn, setSortColumn] = useState<SortColumn>("riwayat");
  const [sortDirection, setSortDirection] = useState<SortDirection>("desc");
  const [openHistoryId, setOpenHistoryId] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    if (!hideMenuOpen) return;
    const handleClickOutside = (event: MouseEvent) => {
      if (
        hideMenuRef.current &&
        !hideMenuRef.current.contains(event.target as Node)
      ) {
        setHideMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [hideMenuOpen]);

  const toggleHiddenStatus = (status: SubmissionStatus) => {
    setHiddenStatuses((prev) =>
      prev.includes(status)
        ? prev.filter((item) => item !== status)
        : [...prev, status]
    );
  };

  const isCrossUnit = mode !== "beranda";
  const colSpan = isCrossUnit ? 6 : 5;

  const suratProducts = useMemo(
    () => PRODUCT_CATALOG.filter((p) => p.category === "surat_notula"),
    []
  );
  const umumProducts = useMemo(
    () => PRODUCT_CATALOG.filter((p) => p.category === "umum"),
    []
  );

  const activeUnit = useMemo(
    () =>
      ORGANIZATION_UNITS.find((unit) => unit.id === activeUnitId) ??
      ORGANIZATION_UNITS[0],
    [activeUnitId]
  );

  const scopedSubmissions = useMemo(
    () =>
      isCrossUnit
        ? submissions
        : submissions.filter((item) => item.unitId === activeUnitId),
    [activeUnitId, isCrossUnit, submissions]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return scopedSubmissions
      .filter((item) => {
        if (mode === "kabiro" && hiddenStatuses.includes(item.status)) {
          return false;
        }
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
          item.requesterName.toLowerCase().includes(q) ||
          item.unitName.toLowerCase().includes(q) ||
          (item.manualNumber ?? "").toLowerCase().includes(q)
        );
      })
      .sort((a, b) =>
        compareSubmissions(a, b, sortColumn, sortDirection, mode)
      );
  }, [
    hiddenStatuses,
    mode,
    productFilter,
    query,
    scopedSubmissions,
    sortColumn,
    sortDirection,
    statusFilter,
  ]);

  const handleSort = (column: SortColumn) => {
    if (sortColumn === column) {
      setSortDirection((prev) => (prev === "desc" ? "asc" : "desc"));
      return;
    }
    setSortColumn(column);
    setSortDirection(column === "riwayat" || column === "aksi" ? "desc" : "asc");
  };

  const renderSortHeader = (
    label: string,
    column: SortColumn,
    alignRight = false
  ) => {
    const isActive = sortColumn === column;
    const ariaSort = isActive
      ? sortDirection === "asc"
        ? "ascending"
        : "descending"
      : "none";
    return (
      <th
        aria-sort={ariaSort}
        className={`px-5 py-3.5 ${alignRight ? "text-right" : ""}`}
      >
        <button
          type="button"
          onClick={() => handleSort(column)}
          className={`inline-flex items-center gap-1 uppercase tracking-wider font-semibold hover:text-zinc-50 transition-colors cursor-pointer ${
            isActive ? "text-red-400" : "text-zinc-400"
          } ${alignRight ? "flex-row-reverse" : ""}`}
          title={`Urutkan berdasarkan ${label}`}
        >
          <span>{label}</span>
          {isActive ? (
            sortDirection === "asc" ? (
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

  const handleDownloadPdf = (record: SubmissionRecord) => {
    if (!record.finalPdf) return;
    const rawUrl = record.finalPdf.downloadUrl;
    if (rawUrl.startsWith("http://") || rawUrl.startsWith("https://")) {
      const anchor = document.createElement("a");
      anchor.href = toDirectDownloadUrl(rawUrl);
      anchor.download = record.finalPdf.fileName || "dokumen-final.pdf";
      anchor.target = "_blank";
      anchor.rel = "noopener noreferrer";
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      return;
    }
    setNotice(
      `Mengunduh berkas PDF final "${record.finalPdf.fileName}"${record.manualNumber ? ` (${record.manualNumber})` : ""}.`
    );
  };

  const headerTitle = isCrossUnit
    ? "Daftar Pengajuan Seluruh Biro & Direktorat"
    : "Daftar Pengajuan Produk Administrasi";

  const actionHeaderLabel =
    mode === "beranda" ? "Aksi" : mode === "kabiro" ? "Draf Docs" : "Dokumen";

  return (
    <section className="rounded-xl border border-zinc-800 bg-[var(--card-bg)] overflow-hidden">
      <div className="p-5 border-b border-zinc-800 space-y-3.5">
        <div>
          <h2 className="text-base font-semibold text-zinc-50">{headerTitle}</h2>
          <p className="text-xs text-zinc-400 mt-0.5">
            {mode === "beranda" ? (
              <>
                Menampilkan pengajuan khusus{" "}
                <strong className="text-zinc-200">{activeUnit.name}</strong>.
                Tombol <strong className="text-zinc-200">Download PDF</strong>{" "}
                hanya aktif setelah link PDF final diunggah oleh Biro KSA.
              </>
            ) : mode === "kabiro" ? (
              "Menampilkan seluruh produk administrasi lintas 12 biro dan direktorat beserta tautan draf Google Docs."
            ) : (
              "Menampilkan seluruh produk administrasi lintas 12 biro dan direktorat beserta tautan draf Google Docs dan PDF final."
            )}
          </p>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center flex-wrap gap-2.5">
          <div className="relative flex-1 min-w-[200px] sm:max-w-xs">
            <Search className="h-4 w-4 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={
                isCrossUnit
                  ? "Cari nomor, pemohon, unit, perihal..."
                  : "Cari nomor, pemohon, perihal..."
              }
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
            {(Object.keys(STATUS_META) as SubmissionStatus[]).map((statusKey) => (
              <option key={statusKey} value={statusKey}>
                {STATUS_META[statusKey].label}
              </option>
            ))}
          </select>

          {mode === "kabiro" && (
            <div ref={hideMenuRef} className="relative">
              <button
                type="button"
                onClick={() => setHideMenuOpen((prev) => !prev)}
                aria-expanded={hideMenuOpen}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium transition-colors cursor-pointer ${
                  hiddenStatuses.length > 0
                    ? "border-red-600/60 bg-red-950/40 text-red-300 hover:bg-red-950/60"
                    : "border-zinc-800 bg-zinc-950 text-zinc-100 hover:bg-zinc-900"
                }`}
              >
                <EyeOff className="h-3.5 w-3.5 shrink-0" />
                <span>
                  {hiddenStatuses.length === 0
                    ? "Sembunyikan Status"
                    : hiddenStatuses.length === 1
                      ? `Disembunyikan: ${STATUS_META[hiddenStatuses[0]].shortLabel}`
                      : `Disembunyikan (${hiddenStatuses.length} status)`}
                </span>
                <ChevronDown className="h-3.5 w-3.5 shrink-0 opacity-70" />
              </button>

              {hideMenuOpen && (
                <div className="absolute left-0 z-20 mt-1.5 w-72 rounded-xl border border-zinc-800 bg-[var(--card-bg)] p-3 shadow-xl space-y-2">
                  <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-zinc-800">
                    <span className="text-[11px] font-semibold text-zinc-200">
                      Sembunyikan status terakhir
                    </span>
                    {hiddenStatuses.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setHiddenStatuses([])}
                        className="text-[11px] font-medium text-red-400 hover:underline cursor-pointer"
                      >
                        Reset
                      </button>
                    )}
                  </div>
                  <div className="space-y-1.5">
                    {(Object.keys(STATUS_META) as SubmissionStatus[]).map(
                      (statusKey) => {
                        const checked = hiddenStatuses.includes(statusKey);
                        return (
                          <label
                            key={statusKey}
                            className="flex items-center gap-2.5 rounded-lg px-2 py-1.5 text-xs text-zinc-200 hover:bg-zinc-900 cursor-pointer"
                          >
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => toggleHiddenStatus(statusKey)}
                              className="rounded border-zinc-700 accent-red-600 focus:ring-red-500"
                            />
                            <span>{STATUS_META[statusKey].label}</span>
                          </label>
                        );
                      }
                    )}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {notice && (
        <div className="mx-5 mt-4 flex items-start justify-between gap-3 rounded-lg border border-red-900/60 bg-red-950/30 px-4 py-3 text-xs text-zinc-100">
          <div className="flex items-start gap-2">
            <Info className="h-4 w-4 shrink-0 mt-0.5 text-red-400" />
            <span>{notice}</span>
          </div>
          <button
            type="button"
            onClick={() => setNotice(null)}
            className="text-red-300 font-medium hover:text-zinc-50 hover:underline shrink-0 cursor-pointer"
          >
            Tutup
          </button>
        </div>
      )}

      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-zinc-800 text-left text-xs">
          <thead className="bg-zinc-900/60 text-zinc-400 font-semibold uppercase tracking-wider text-[11px]">
            <tr>
              {renderSortHeader("Nomor", "nomor")}
              {renderSortHeader("Pemohon", "pemohon")}
              {isCrossUnit && renderSortHeader("Direktorat / Biro", "unit")}
              {renderSortHeader("Perihal", "perihal")}
              {renderSortHeader("Riwayat", "riwayat")}
              {renderSortHeader(actionHeaderLabel, "aksi", true)}
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-800/80 bg-[var(--card-bg)]">
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={colSpan} className="px-5 py-12 text-center text-zinc-500">
                  Tidak ada pengajuan yang cocok dengan filter pencarian.
                </td>
              </tr>
            ) : (
              filtered.map((item) => {
                const pdfReady = item.finalPdf !== null;
                const pdfIsExternal =
                  item.finalPdf !== null &&
                  (item.finalPdf.downloadUrl.startsWith("http://") ||
                    item.finalPdf.downloadUrl.startsWith("https://"));
                const isOpen = openHistoryId === item.id;
                const history = resolveStatusHistory(item);
                return (
                  <tr
                    key={item.id}
                    className="hover:bg-zinc-900/50 transition-colors"
                  >
                    <td className="px-5 py-4 align-top whitespace-nowrap">
                      {item.manualNumber ? (
                        <span className="font-mono font-semibold text-zinc-100">
                          {item.manualNumber}
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-md bg-zinc-900 border border-zinc-800 px-2 py-0.5 text-[11px] font-medium text-zinc-400">
                          Belum bernomor
                        </span>
                      )}
                    </td>

                    <td className="px-5 py-4 align-top whitespace-nowrap">
                      <p className="font-semibold text-zinc-100">
                        {item.requesterName}
                      </p>
                      <p className="text-[11px] text-zinc-500 mt-0.5">
                        {item.requesterPosition}
                      </p>
                    </td>

                    {isCrossUnit && (
                      <td className="px-5 py-4 align-top max-w-[240px]">
                        <p className="font-medium text-zinc-300 leading-snug">
                          {item.unitName}
                        </p>
                      </td>
                    )}

                    <td className="px-5 py-4 align-top max-w-sm">
                      <p className="font-semibold text-zinc-100 leading-snug">
                        {item.subject}
                      </p>
                      <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-zinc-400">
                        <span className="inline-flex items-center gap-1">
                          <FileText className="h-3 w-3 text-zinc-500" />
                          {item.productName}
                        </span>
                        {!isCrossUnit && (
                          <>
                            <span>•</span>
                            <span>{item.unitName}</span>
                          </>
                        )}
                      </div>
                    </td>

                    <td className="px-5 py-4 align-top">
                      <button
                        type="button"
                        onClick={() =>
                          setOpenHistoryId((prev) =>
                            prev === item.id ? null : item.id
                          )
                        }
                        aria-expanded={isOpen}
                        title="Klik untuk melihat riwayat status & waktu"
                        className="inline-flex items-center gap-1.5 text-left cursor-pointer group"
                      >
                        <StatusBadge status={item.status} />
                        {isOpen ? (
                          <ChevronUp className="h-3.5 w-3.5 text-zinc-400 group-hover:text-zinc-50 shrink-0" />
                        ) : (
                          <ChevronDown className="h-3.5 w-3.5 text-zinc-500 group-hover:text-zinc-200 shrink-0" />
                        )}
                      </button>

                      {isOpen && (
                        <div className="mt-2.5 rounded-lg border border-zinc-800 bg-zinc-950 p-3 space-y-2 min-w-[230px]">
                          <ol className="space-y-1.5">
                            {[...history].reverse().map((entry, idx) => (
                              <li
                                key={`${entry.status}-${entry.timestamp}-${idx}`}
                                className="flex items-start gap-2 text-[11px]"
                              >
                                <span
                                  className={`mt-1.5 h-1.5 w-1.5 rounded-full shrink-0 ${
                                    idx === 0 ? "bg-red-500" : "bg-zinc-600"
                                  }`}
                                />
                                <div>
                                  <p
                                    className={
                                      idx === 0
                                        ? "font-semibold text-zinc-50"
                                        : "font-medium text-zinc-400"
                                    }
                                  >
                                    {STATUS_META[entry.status].label}
                                  </p>
                                  <p className="text-[10px] text-zinc-500">
                                    {formatDateTime(entry.timestamp)}
                                  </p>
                                </div>
                              </li>
                            ))}
                          </ol>
                        </div>
                      )}
                    </td>

                    <td className="px-5 py-4 align-top text-right whitespace-nowrap">
                      {mode === "beranda" && (
                        <>
                          <button
                            type="button"
                            disabled={!pdfReady}
                            onClick={() => handleDownloadPdf(item)}
                            title={
                              pdfReady
                                ? "Download PDF Final"
                                : "Menunggu link PDF final diunggah oleh Biro KSA"
                            }
                            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition-colors ${
                              pdfReady
                                ? "bg-red-600 text-white hover:bg-red-500 cursor-pointer"
                                : "bg-zinc-900 text-zinc-600 border border-zinc-800 cursor-not-allowed"
                            }`}
                          >
                            {pdfReady ? (
                              <Download className="h-3.5 w-3.5" />
                            ) : (
                              <Lock className="h-3.5 w-3.5" />
                            )}
                            <span>Download PDF</span>
                          </button>
                          {!pdfReady && (
                            <p className="text-[10px] text-zinc-500 mt-1">
                              Menunggu PDF final KSA
                            </p>
                          )}
                        </>
                      )}

                      {mode === "kabiro" &&
                        (item.google_doc_url ? (
                          <a
                            href={item.google_doc_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-2 text-xs font-semibold text-zinc-100 hover:bg-zinc-800 hover:border-zinc-600 transition-colors"
                          >
                            <ExternalLink className="h-3.5 w-3.5" />
                            <span>Buka Draf Docs</span>
                          </a>
                        ) : (
                          <span className="text-[11px] text-zinc-500">
                            Belum tersedia
                          </span>
                        ))}

                      {mode === "sekjen" && (
                        <div className="flex flex-col items-end gap-1.5">
                          {item.google_doc_url ? (
                            <a
                              href={item.google_doc_url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-1.5 text-xs font-semibold text-zinc-100 hover:bg-zinc-800 hover:border-zinc-600 transition-colors"
                            >
                              <ExternalLink className="h-3.5 w-3.5" />
                              <span>Buka Draf Docs</span>
                            </a>
                          ) : (
                            <span className="text-[11px] text-zinc-500">
                              Draf belum tersedia
                            </span>
                          )}

                          {pdfReady ? (
                            pdfIsExternal ? (
                              <a
                                href={item.finalPdf!.downloadUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1.5 rounded-lg bg-red-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-red-500 transition-colors"
                              >
                                <ExternalLink className="h-3.5 w-3.5" />
                                <span>Buka PDF</span>
                              </a>
                            ) : (
                              <button
                                type="button"
                                onClick={() =>
                                  setNotice(
                                    `Berkas PDF final "${item.finalPdf!.fileName}" tersedia di penyimpanan Drive KSA.`
                                  )
                                }
                                className="inline-flex items-center gap-1.5 rounded-lg bg-red-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-red-500 transition-colors cursor-pointer"
                              >
                                <FileText className="h-3.5 w-3.5" />
                                <span>Buka PDF</span>
                              </button>
                            )
                          ) : (
                            <span className="text-[11px] text-zinc-500">
                              PDF belum tersedia
                            </span>
                          )}
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
