import { kindGroup, labelOf, ORDER_KINDS, STATUSES, type Lang } from "@/lib/domain";
import { cn } from "@/lib/utils";

const GROUP_CLASS: Record<string, string> = {
  ban: "bg-ban-soft text-ban border-ban/30",
  permit: "bg-permit-soft text-permit border-permit/30",
  approval: "bg-approval-soft text-approval border-approval/30",
  restriction: "bg-approval-soft text-approval border-approval/30",
  other: "bg-neutralstate-soft text-neutralstate border-neutralstate/30",
};

export function KindBadge({ kind, lang, custom }: { kind: string; lang: Lang; custom?: string | null }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-semibold tracking-tight",
        GROUP_CLASS[kindGroup(kind)],
      )}
    >
      {kind === "other" && custom ? custom : labelOf(ORDER_KINDS, kind, lang)}
    </span>
  );
}

const STATUS_CLASS: Record<string, string> = {
  active: "bg-permit-soft text-permit border-permit/30",
  expired: "bg-neutralstate-soft text-neutralstate border-neutralstate/30",
  cancelled: "bg-neutralstate-soft text-neutralstate border-neutralstate/30",
  archived: "bg-neutralstate-soft text-neutralstate border-neutralstate/30",
  suspended: "bg-approval-soft text-approval border-approval/30",
};

export function StatusBadge({ status, lang }: { status: string; lang: Lang }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-medium",
        STATUS_CLASS[status] ?? STATUS_CLASS["archived"],
      )}
    >
      {labelOf(STATUSES, status, lang)}
    </span>
  );
}
