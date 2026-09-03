import { kindGroup, labelOf, ORDER_KINDS, STATUSES, type Lang } from "@/lib/domain";
import { cn } from "@/lib/utils";

const GROUP_CLASS: Record<string, string> = {
  ban: "bg-ban-soft text-ban border-ban/40 shadow-[0_0_14px_-4px_rgba(255,77,109,0.45)]",
  permit: "bg-permit-soft text-permit border-permit/40 shadow-[0_0_14px_-4px_rgba(57,255,20,0.4)]",
  approval: "bg-approval-soft text-approval border-approval/40 shadow-[0_0_14px_-4px_rgba(255,204,0,0.4)]",
  restriction: "bg-approval-soft text-approval border-approval/40 shadow-[0_0_14px_-4px_rgba(255,204,0,0.4)]",
  other: "bg-neutralstate-soft text-neutralstate border-neutralstate/40",
};

export function KindBadge({ kind, lang, custom }: { kind: string; lang: Lang; custom?: string | null }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-semibold tracking-tight backdrop-blur-sm",
        GROUP_CLASS[kindGroup(kind)],
      )}
    >
      {kind === "other" && custom ? custom : labelOf(ORDER_KINDS, kind, lang)}
    </span>
  );
}

const STATUS_CLASS: Record<string, string> = {
  active: "bg-permit-soft text-permit border-permit/40 shadow-[0_0_14px_-4px_rgba(57,255,20,0.4)]",
  expired: "bg-neutralstate-soft text-neutralstate border-neutralstate/40",
  cancelled: "bg-neutralstate-soft text-neutralstate border-neutralstate/40",
  archived: "bg-neutralstate-soft text-neutralstate border-neutralstate/40",
  suspended: "bg-approval-soft text-approval border-approval/40 shadow-[0_0_14px_-4px_rgba(255,204,0,0.4)]",
};

export function StatusBadge({ status, lang }: { status: string; lang: Lang }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-medium backdrop-blur-sm",
        STATUS_CLASS[status] ?? STATUS_CLASS["archived"],
      )}
    >
      {labelOf(STATUSES, status, lang)}
    </span>
  );
}
