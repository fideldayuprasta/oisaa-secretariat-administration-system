export type ProductCategory = "surat_notula" | "umum";

export type SubmissionStatus =
  | "menunggu_kajian"
  | "lolos_kajian_ttd"
  | "revisi_mayor"
  | "revisi_diajukan"
  | "terbit";

export type UserRole =
  | "pemohon"
  | "ksa_kajian"
  | "kabiro_wakabiro"
  | "sekjen_sekek";

export type RequesterPosition = "Sekbiro" | "Sekdir" | "Sekbid" | "Lainnya";

export type DocumentSourceMode = "auto_template" | "manual_link";

export interface OrganizationUnit {
  id: string;
  code: string;
  name: string;
  type: "Biro" | "Direktorat";
  shortNote: string;
}

export interface ProductCatalogItem {
  id: string;
  name: string;
  category: ProductCategory;
  slaLabel: string;
  slaMinWorkdays: number;
  slaMaxWorkdays: number;
  description: string;
  templateReady: boolean;
  placeholders: string[];
  emailApprovalNote: string;
}

export interface PicSlot {
  id: string;
  division: "kajian_surat";
  label: string;
  name: string;
  assignedScope: string;
  status: "menunggu_nama" | "aktif";
}

export interface SlaTrace {
  baseWorkdaysMin: number;
  baseWorkdaysMax: number;
  slaPaused: boolean;
  sla_paused_at: string | null;
  sla_resumed_at: string | null;
  sla_bonus_days: number;
  major_revision_count: number;
  due_at: string;
  notes: string;
}

export interface FinalPdfMetadata {
  fileName: string;
  fileSizeKb: number;
  uploadedAt: string;
  uploadedBy: string;
  downloadUrl: string;
}

export interface StatusHistoryEntry {
  status: SubmissionStatus;
  timestamp: string;
}

export interface SubmissionRecord {
  id: string;
  /** Diisi MANUAL oleh petugas KSA (tanpa generator otomatis di v1). */
  manualNumber: string | null;
  subject: string;
  productId: string;
  productName: string;
  category: ProductCategory;
  unitId: string;
  unitName: string;
  requesterName: string;
  requesterPosition: RequesterPosition;
  /** Wajib true jika disusun oleh Sekbid. */
  leaderAcknowledged: boolean;
  /** Wajib menggunakan Tempat Penerima/Tujuan (bukan tempat penandatanganan). */
  recipientPlace: string;
  recipientName: string;
  status: SubmissionStatus;
  submittedAt: string;
  updatedAt: string;
  documentSource: DocumentSourceMode;
  google_doc_id: string | null;
  google_doc_url: string | null;
  finalPdf: FinalPdfMetadata | null;
  assignedPicId: string | null;
  revisionNote: string | null;
  archivedAt: string | null;
  statusHistory?: StatusHistoryEntry[];
  sla: SlaTrace;
}

export interface StatusMeta {
  label: string;
  shortLabel: string;
  description: string;
  tone: "slate" | "blue" | "amber" | "violet" | "emerald" | "rose";
}

export interface RoleMeta {
  id: UserRole;
  title: string;
  subtitle: string;
  capacityNote: string;
  summary: string;
}
