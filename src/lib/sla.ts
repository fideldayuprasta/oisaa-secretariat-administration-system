import type {
  SlaTrace,
  StatusHistoryEntry,
  SubmissionRecord,
} from "@/types/administration";

/**
 * Menambahkan sejumlah hari kerja (Senin–Jumat) pada tanggal ISO.
 * Digunakan untuk simulasi frontend bonus +1 hari kerja saat Revisi Mayor disubmit ulang.
 */
export function addWorkdays(isoDate: string, workdays: number): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) {
    return isoDate;
  }

  let remaining = Math.max(0, Math.floor(workdays));
  while (remaining > 0) {
    date.setUTCDate(date.getUTCDate() + 1);
    const day = date.getUTCDay();
    if (day !== 0 && day !== 6) {
      remaining -= 1;
    }
  }
  return date.toISOString();
}

export function formatShortDate(isoDate: string | null): string {
  if (!isoDate) return "—";
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return isoDate;
  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(date);
}

export function formatDateTime(isoDate: string | null): string {
  if (!isoDate) return "—";
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return isoDate;
  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

export function formatSlaRange(sla: SlaTrace): string {
  const base =
    sla.baseWorkdaysMin === sla.baseWorkdaysMax
      ? `${sla.baseWorkdaysMin} hari kerja`
      : `${sla.baseWorkdaysMin}–${sla.baseWorkdaysMax} hari kerja`;
  if (sla.sla_bonus_days > 0) {
    return `${base} (+${sla.sla_bonus_days} hr bonus)`;
  }
  return base;
}

/** Menghentikan timer SLA saat status diubah menjadi Revisi Mayor oleh KSA. */
export function pauseSlaForMajorRevision(sla: SlaTrace, reason: string): SlaTrace {
  const now = new Date().toISOString();
  return {
    ...sla,
    slaPaused: true,
    sla_paused_at: now,
    major_revision_count: sla.major_revision_count + 1,
    notes: reason || "Timer SLA dijeda karena Revisi Mayor oleh KSA.",
  };
}

/**
 * Melanjutkan kembali timer SLA saat pemohon mengirim ulang Revisi Mayor.
 * Target/batas waktu layanan bertambah otomatis +1 hari kerja per siklus.
 */
export function resumeSlaAfterMajorRevision(sla: SlaTrace): SlaTrace {
  const now = new Date().toISOString();
  const nextDue = addWorkdays(sla.due_at, 1);
  return {
    ...sla,
    slaPaused: false,
    sla_resumed_at: now,
    sla_bonus_days: sla.sla_bonus_days + 1,
    due_at: nextDue,
    notes: "Revisi diajukan ulang. Timer SLA aktif kembali dengan bonus +1 hari kerja.",
  };
}

/**
 * Mengembalikan riwayat status pengajuan secara kronologis (lama -> terbaru),
 * dengan fallback otomatis untuk data lama yang belum menyimpan statusHistory.
 */
export function resolveStatusHistory(
  record: SubmissionRecord
): StatusHistoryEntry[] {
  if (record.statusHistory && record.statusHistory.length > 0) {
    return record.statusHistory;
  }
  const fallback: StatusHistoryEntry[] = [
    { status: "menunggu_kajian", timestamp: record.submittedAt },
  ];
  if (record.status === "revisi_diajukan" && record.sla.sla_paused_at) {
    fallback.push({
      status: "revisi_mayor",
      timestamp: record.sla.sla_paused_at,
    });
  } else if (record.status === "terbit" && record.finalPdf?.uploadedAt) {
    fallback.push({
      status: "lolos_kajian_ttd",
      timestamp: record.finalPdf.uploadedAt,
    });
  }
  if (
    record.status !== "menunggu_kajian" ||
    record.updatedAt !== record.submittedAt
  ) {
    fallback.push({ status: record.status, timestamp: record.updatedAt });
  }
  return fallback;
}
