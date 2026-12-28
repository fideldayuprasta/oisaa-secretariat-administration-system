import { STATUS_META } from "@/lib/constants";
import type { SubmissionStatus } from "@/types/administration";

const TONE_CLASSES = {
  slate: "bg-zinc-900 text-zinc-300 border-zinc-700",
  blue: "bg-zinc-800 text-zinc-100 border-zinc-600",
  amber: "bg-red-950/60 text-red-200 border-red-800/70",
  violet: "bg-zinc-800 text-zinc-200 border-zinc-700",
  emerald: "bg-zinc-50 text-zinc-950 border-zinc-50 font-semibold",
  rose: "bg-red-600/15 text-red-300 border-red-600/40",
};

export function StatusBadge({
  status,
  compact = false,
}: {
  status: SubmissionStatus;
  compact?: boolean;
}) {
  const meta = STATUS_META[status];
  return (
    <span
      title={meta.description}
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap ${TONE_CLASSES[meta.tone]}`}
    >
      {compact ? meta.shortLabel : meta.label}
    </span>
  );
}
