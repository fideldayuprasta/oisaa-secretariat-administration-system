"use client";

import { useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Link2,
  Plus,
  Send,
  Trash2,
} from "lucide-react";
import { useSubmissions } from "@/components/SubmissionsProvider";
import { ORGANIZATION_UNITS, PRODUCT_CATALOG } from "@/lib/constants";
import { addWorkdays } from "@/lib/sla";
import type { RequesterPosition, SubmissionRecord } from "@/types/administration";

interface DraftLinkFormItem {
  id: string;
  isOpen: boolean;
  googleDocUrl: string;
  productId: string;
  requesterName: string;
  requesterPosition: RequesterPosition;
  leaderAcknowledged: boolean;
  subject: string;
  documentDate: string;
}

function extractGoogleDocId(url: string): string | null {
  const match = url.match(/\/document\/d\/([a-zA-Z0-9_-]+)/);
  return match ? match[1] : null;
}

function isValidHttpUrl(value: string): boolean {
  try {
    const parsed = new URL(value);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

function createFormItem(
  id: string,
  defaults: {
    isOpen?: boolean;
    productId: string;
    requesterName: string;
    requesterPosition: RequesterPosition;
    leaderAcknowledged: boolean;
    subject?: string;
    documentDate: string;
  }
): DraftLinkFormItem {
  return {
    id,
    isOpen: defaults.isOpen ?? true,
    googleDocUrl: "",
    productId: defaults.productId,
    requesterName: defaults.requesterName,
    requesterPosition: defaults.requesterPosition,
    leaderAcknowledged: defaults.leaderAcknowledged,
    subject: defaults.subject ?? "",
    documentDate: defaults.documentDate,
  };
}

export function ComposeForm() {
  const { addSubmissions, activeUnitId } = useSubmissions();
  const searchParams = useSearchParams();
  const initialProductParam = searchParams.get("produk");
  const defaultProduct =
    PRODUCT_CATALOG.find((p) => p.id === initialProductParam) ??
    PRODUCT_CATALOG.find((p) => p.id === "prod-sperm-audiensi") ??
    PRODUCT_CATALOG[0];

  const activeUnit = useMemo(
    () =>
      ORGANIZATION_UNITS.find((u) => u.id === activeUnitId) ??
      ORGANIZATION_UNITS[0],
    [activeUnitId]
  );

  const counterRef = useRef(1);
  const lastCardRef = useRef<HTMLDivElement | null>(null);

  const [items, setItems] = useState<DraftLinkFormItem[]>([
    createFormItem("ITEM-1", {
      productId: defaultProduct.id,
      requesterName: "",
      requesterPosition: "Sekbiro",
      leaderAcknowledged: false,
      documentDate: "2026-12-25",
    }),
  ]);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const suratProducts = useMemo(
    () => PRODUCT_CATALOG.filter((p) => p.category === "surat_notula"),
    []
  );
  const umumProducts = useMemo(
    () => PRODUCT_CATALOG.filter((p) => p.category === "umum"),
    []
  );

  const updateItem = <K extends keyof DraftLinkFormItem>(
    itemId: string,
    field: K,
    value: DraftLinkFormItem[K]
  ) => {
    setItems((prev) =>
      prev.map((item) => {
        if (item.id !== itemId) return item;
        if (field === "requesterPosition" && value !== "Sekbid") {
          return { ...item, [field]: value, leaderAcknowledged: false };
        }
        return { ...item, [field]: value };
      })
    );
  };

  const handleAddAnother = () => {
    setErrorMsg(null);
    setSuccessMsg(null);
    counterRef.current += 1;
    const first = items[0];
    const nextItem = createFormItem(`ITEM-${counterRef.current}`, {
      isOpen: false,
      productId: first.productId,
      requesterName: first.requesterName,
      requesterPosition: first.requesterPosition,
      leaderAcknowledged:
        first.requesterPosition === "Sekbid"
          ? first.leaderAcknowledged
          : false,
      subject: first.subject,
      documentDate: first.documentDate,
    });
    setItems((prev) => [...prev, nextItem]);

    requestAnimationFrame(() => {
      lastCardRef.current?.scrollIntoView({
        behavior: "smooth",
        block: "nearest",
      });
    });
  };

  const handleToggleItem = (itemId: string) => {
    setItems((prev) =>
      prev.map((item) =>
        item.id === itemId ? { ...item, isOpen: !item.isOpen } : item
      )
    );
  };

  const handleRemoveItem = (itemId: string) => {
    if (items.length <= 1) return;
    setItems((prev) => prev.filter((item) => item.id !== itemId));
  };

  const expandItem = (itemId: string) => {
    setItems((prev) =>
      prev.map((entry) =>
        entry.id === itemId ? { ...entry, isOpen: true } : entry
      )
    );
  };

  const handleSubmitAll = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    for (let i = 0; i < items.length; i += 1) {
      const item = items[i];
      const prefix = items.length > 1 ? `Pengajuan #${i + 1}: ` : "";

      const trimmedUrl = item.googleDocUrl.trim();
      if (!trimmedUrl) {
        expandItem(item.id);
        setErrorMsg(`${prefix}Tautan Draft Docs wajib diisi.`);
        return;
      }
      if (!isValidHttpUrl(trimmedUrl)) {
        expandItem(item.id);
        setErrorMsg(
          `${prefix}Tautan Draft Docs harus berupa URL valid (diawali https://...).`
        );
        return;
      }
      if (!item.requesterName.trim()) {
        expandItem(item.id);
        setErrorMsg(`${prefix}Nama pemohon wajib diisi.`);
        return;
      }
      if (item.requesterPosition === "Sekbid" && !item.leaderAcknowledged) {
        expandItem(item.id);
        setErrorMsg(
          `${prefix}Karena disusun oleh Sekbid, wajib menandai persetujuan/sepengetahuan Sekbiro/Sekdir & Direktur.`
        );
        return;
      }
      if (!item.subject.trim()) {
        expandItem(item.id);
        setErrorMsg(`${prefix}Perihal atau judul dokumen wajib diisi.`);
        return;
      }
    }

    const now = new Date();
    const nowIso = now.toISOString();
    const newRecords: SubmissionRecord[] = items.map((item, idx) => {
      const product =
        PRODUCT_CATALOG.find((p) => p.id === item.productId) ??
        PRODUCT_CATALOG[0];
      const submittedIso = item.documentDate
        ? `${item.documentDate}T${String(now.getUTCHours()).padStart(2, "0")}:${String(now.getUTCMinutes()).padStart(2, "0")}:00.000Z`
        : nowIso;
      const cleanUrl = item.googleDocUrl.trim();
      return {
        id: `REQ-${Date.now()}-${idx + 1}`,
        manualNumber: null,
        subject: item.subject.trim(),
        productId: product.id,
        productName: product.name,
        category: product.category,
        unitId: activeUnit.id,
        unitName: activeUnit.name,
        requesterName: item.requesterName.trim(),
        requesterPosition: item.requesterPosition,
        leaderAcknowledged:
          item.requesterPosition === "Sekbid"
            ? item.leaderAcknowledged
            : true,
        recipientPlace: "",
        recipientName: "",
        status: "menunggu_kajian",
        submittedAt: submittedIso,
        updatedAt: nowIso,
        documentSource: "manual_link",
        google_doc_id: extractGoogleDocId(cleanUrl),
        google_doc_url: cleanUrl,
        finalPdf: null,
        assignedPicId: null,
        revisionNote: null,
        archivedAt: null,
        statusHistory: [
          { status: "menunggu_kajian", timestamp: submittedIso },
        ],
        sla: {
          baseWorkdaysMin: product.slaMinWorkdays,
          baseWorkdaysMax: product.slaMaxWorkdays,
          slaPaused: false,
          sla_paused_at: null,
          sla_resumed_at: null,
          sla_bonus_days: 0,
          major_revision_count: 0,
          due_at: addWorkdays(submittedIso, product.slaMaxWorkdays),
          notes: "Menunggu kajian awal sekretariat/KSA.",
        },
      };
    });

    addSubmissions(newRecords);

    const total = newRecords.length;
    setSuccessMsg(
      `${total} pengajuan berhasil dikirim atas nama ${activeUnit.name} dan telah masuk ke daftar pengajuan di Beranda.`
    );

    const first = items[0];
    counterRef.current += 1;
    setItems([
      createFormItem(`ITEM-${counterRef.current}`, {
        productId: defaultProduct.id,
        requesterName: first.requesterName,
        requesterPosition: first.requesterPosition,
        leaderAcknowledged:
          first.requesterPosition === "Sekbid"
            ? first.leaderAcknowledged
            : false,
        documentDate: first.documentDate,
      }),
    ]);
  };

  return (
    <form onSubmit={handleSubmitAll} className="space-y-6">
      {errorMsg && (
        <div className="flex items-start gap-2.5 rounded-xl border border-red-800/70 bg-red-950/40 px-4 py-3 text-xs text-red-200">
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-red-400" />
          <span>{errorMsg}</span>
        </div>
      )}

      {successMsg && (
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 rounded-xl border border-zinc-700 bg-zinc-900 px-4 py-3 text-xs text-zinc-100">
          <div className="flex items-start gap-2.5">
            <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5 text-zinc-50" />
            <span>{successMsg}</span>
          </div>
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-lg bg-zinc-50 px-3 py-1.5 text-xs font-semibold text-zinc-950 hover:bg-zinc-200 shrink-0"
          >
            <span>Lihat di Beranda</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      )}

      <div className="space-y-5">
        {items.map((item, index) => {
          const isLast = index === items.length - 1;
          return (
            <div
              key={item.id}
              ref={isLast ? lastCardRef : undefined}
              className="rounded-xl border border-zinc-800 bg-[var(--card-bg)] overflow-hidden"
            >
              <div
                className={`px-6 py-4 bg-zinc-900/50 flex items-center justify-between gap-3 ${
                  item.isOpen ? "border-b border-zinc-800" : ""
                }`}
              >
                <button
                  type="button"
                  onClick={() => handleToggleItem(item.id)}
                  aria-expanded={item.isOpen}
                  className="flex-1 flex items-center gap-2 text-left text-base font-semibold text-zinc-50 hover:text-red-400 transition-colors cursor-pointer"
                >
                  {item.isOpen ? (
                    <ChevronDown className="h-4.5 w-4.5 text-zinc-400 shrink-0" />
                  ) : (
                    <ChevronRight className="h-4.5 w-4.5 text-zinc-400 shrink-0" />
                  )}
                  <span>
                    {items.length > 1
                      ? `Formulir Pengajuan #${index + 1}`
                      : "Kirim Tautan Draft Docs"}
                  </span>
                </button>
                {items.length > 1 && (
                  <button
                    type="button"
                    onClick={() => handleRemoveItem(item.id)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-red-900/70 bg-red-950/40 px-3 py-1.5 text-xs font-medium text-red-300 hover:bg-red-950/80 transition-colors shrink-0 cursor-pointer"
                    aria-label={`Hapus pengajuan nomor ${index + 1}`}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>Hapus</span>
                  </button>
                )}
              </div>

              {item.isOpen && (
                <div className="p-6 space-y-6">
                  {/* Tautan Draft Docs (paling atas) & Jenis Produk */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="sm:col-span-2">
                      <label
                        htmlFor={`doc-url-${item.id}`}
                        className="block text-xs font-semibold text-zinc-200 mb-1.5"
                      >
                        Tautan Draft Docs
                      </label>
                      <div className="relative">
                        <Link2 className="h-4 w-4 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
                        <input
                          id={`doc-url-${item.id}`}
                          type="url"
                          value={item.googleDocUrl}
                          onChange={(e) =>
                            updateItem(item.id, "googleDocUrl", e.target.value)
                          }
                          placeholder="https://docs.google.com/document/d/.../edit"
                          className="w-full rounded-lg border border-zinc-800 bg-zinc-950 pl-9 pr-3 py-2.5 text-xs text-zinc-100 placeholder:text-zinc-500 focus:border-red-500 focus:outline-none focus:ring-2 focus:ring-red-500/20"
                        />
                      </div>
                      <p className="mt-1.5 text-[11px] text-zinc-500">
                        Pastikan akses berbagi sudah dibuka untuk akun Biro KSA.
                      </p>
                    </div>

                    <div className="sm:col-span-2">
                      <label
                        htmlFor={`product-select-${item.id}`}
                        className="block text-xs font-semibold text-zinc-200 mb-1.5"
                      >
                        Jenis Produk Administrasi
                      </label>
                      <select
                        id={`product-select-${item.id}`}
                        value={item.productId}
                        onChange={(e) =>
                          updateItem(item.id, "productId", e.target.value)
                        }
                        className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2.5 text-xs text-zinc-100 focus:border-red-500 focus:outline-none focus:ring-2 focus:ring-red-500/20"
                      >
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
                    </div>
                  </div>

                  {/* Identitas Pemohon */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-zinc-800/80">
                    <div>
                      <label
                        htmlFor={`requester-name-${item.id}`}
                        className="block text-xs font-semibold text-zinc-200 mb-1.5"
                      >
                        Nama Pemohon
                      </label>
                      <input
                        id={`requester-name-${item.id}`}
                        type="text"
                        value={item.requesterName}
                        onChange={(e) =>
                          updateItem(item.id, "requesterName", e.target.value)
                        }
                        placeholder="Contoh: Bima Sakti"
                        className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2.5 text-xs text-zinc-100 placeholder:text-zinc-500 focus:border-red-500 focus:outline-none focus:ring-2 focus:ring-red-500/20"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor={`requester-position-${item.id}`}
                        className="block text-xs font-semibold text-zinc-200 mb-1.5"
                      >
                        Jabatan Pemohon
                      </label>
                      <select
                        id={`requester-position-${item.id}`}
                        value={item.requesterPosition}
                        onChange={(e) =>
                          updateItem(
                            item.id,
                            "requesterPosition",
                            e.target.value as RequesterPosition
                          )
                        }
                        className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2.5 text-xs text-zinc-100 focus:border-red-500 focus:outline-none focus:ring-2 focus:ring-red-500/20"
                      >
                        <option value="Sekbiro">Sekbiro</option>
                        <option value="Sekdir">Sekdir</option>
                        <option value="Sekbid">Sekbid</option>
                        <option value="Lainnya">Lainnya</option>
                      </select>
                    </div>

                    {item.requesterPosition === "Sekbid" && (
                      <div className="sm:col-span-2 rounded-xl border border-red-900/60 bg-red-950/30 p-3.5">
                        <label className="flex items-start gap-2.5 cursor-pointer text-xs text-zinc-200">
                          <input
                            type="checkbox"
                            checked={item.leaderAcknowledged}
                            onChange={(e) =>
                              updateItem(
                                item.id,
                                "leaderAcknowledged",
                                e.target.checked
                              )
                            }
                            className="mt-0.5 rounded border-zinc-700 accent-red-600 focus:ring-red-500"
                          />
                          <span>
                            <strong className="text-red-300">
                              Wajib untuk Sekbid:
                            </strong>{" "}
                            Saya menyatakan pengajuan ini telah disetujui dan
                            diketahui oleh{" "}
                            <strong className="text-zinc-50">
                              Sekbiro/Sekdir &amp; Direktur
                            </strong>{" "}
                            unit terkait.
                          </span>
                        </label>
                      </div>
                    )}
                  </div>

                  {/* Perihal & Tanggal */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-zinc-800/80">
                    <div className="sm:col-span-2">
                      <label
                        htmlFor={`subject-input-${item.id}`}
                        className="block text-xs font-semibold text-zinc-200 mb-1.5"
                      >
                        Perihal / Judul Dokumen
                      </label>
                      <input
                        id={`subject-input-${item.id}`}
                        type="text"
                        value={item.subject}
                        onChange={(e) =>
                          updateItem(item.id, "subject", e.target.value)
                        }
                        placeholder="Contoh: Permohonan Narasumber Webinar Kebijakan Pendidikan Global"
                        className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2.5 text-xs text-zinc-100 placeholder:text-zinc-500 focus:border-red-500 focus:outline-none focus:ring-2 focus:ring-red-500/20"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor={`document-date-${item.id}`}
                        className="block text-xs font-semibold text-zinc-200 mb-1.5"
                      >
                        Tanggal Pengajuan
                      </label>
                      <input
                        id={`document-date-${item.id}`}
                        type="date"
                        value={item.documentDate}
                        onChange={(e) =>
                          updateItem(item.id, "documentDate", e.target.value)
                        }
                        className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2.5 text-xs text-zinc-100 focus:border-red-500 focus:outline-none focus:ring-2 focus:ring-red-500/20"
                      />
                    </div>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Tombol Aksi Bawah */}
      <div className="rounded-xl border border-zinc-800 bg-[var(--card-bg)] px-6 py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <button
          type="button"
          onClick={handleAddAnother}
          className="inline-flex items-center justify-center gap-2 rounded-lg border border-zinc-700 bg-zinc-900 px-4 py-2.5 text-xs font-semibold text-zinc-100 hover:bg-zinc-800 hover:border-zinc-600 transition-colors cursor-pointer"
        >
          <Plus className="h-4 w-4" />
          <span>Buat lainnya</span>
        </button>

        <button
          type="submit"
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-red-600 px-5 py-2.5 text-xs font-semibold text-white hover:bg-red-500 transition-colors cursor-pointer"
        >
          <Send className="h-4 w-4" />
          <span>
            {items.length > 1
              ? `Kirim Semua Pengajuan (${items.length})`
              : "Kirim Pengajuan"}
          </span>
        </button>
      </div>
    </form>
  );
}
