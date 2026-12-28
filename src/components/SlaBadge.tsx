import { Clock, PauseCircle, PlusCircle } from "lucide-react";
import { formatSlaRange, formatShortDate } from "@/lib/sla";
import type { SlaTrace } from "@/types/administration";

export function SlaBadge({ sla }: { sla: SlaTrace }) {
  return (
    <div className="space-y-1">
      <div className="flex flex-wrap items-center gap-1.5">
        {sla.slaPaused ? (
          <span className="inline-flex items-center gap-1 rounded-full bg-red-600/15 border border-red-600/40 px-2 py-0.5 text-[11px] font-medium text-red-300">
            <PauseCircle className="h-3 w-3" />
            Dijeda (Pause)
          </span>
        ) : (
          <span className="inline-flex items-center gap-1 rounded-full bg-zinc-900 border border-zinc-800 px-2 py-0.5 text-[11px] font-medium text-zinc-300">
            <Clock className="h-3 w-3" />
            {formatSlaRange(sla)}
          </span>
        )}
        {sla.sla_bonus_days > 0 && (
          <span className="inline-flex items-center gap-1 rounded-full bg-zinc-800 border border-zinc-700 px-2 py-0.5 text-[11px] font-medium text-zinc-100">
            <PlusCircle className="h-3 w-3" />+{sla.sla_bonus_days} hari kerja
          </span>
        )}
      </div>
      <p className="text-[11px] text-zinc-500">
        Target:{" "}
        <span className="font-medium text-zinc-200">
          {formatShortDate(sla.due_at)}
        </span>
        {sla.major_revision_count > 0 && (
          <span className="ml-1.5">
            • Revisi mayor: {sla.major_revision_count}×
          </span>
        )}
      </p>
    </div>
  );
}
