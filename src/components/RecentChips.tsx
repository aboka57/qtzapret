import { History, X } from "lucide-react";

export function RecentChips({
  items,
  onPick,
  onClear,
}: {
  items: string[];
  onPick: (v: string) => void;
  onClear: () => void;
}) {
  if (!items.length) return null;
  return (
    <div className="flex flex-wrap items-center gap-1.5 pt-1">
      <History className="h-3.5 w-3.5 text-muted-foreground" />
      {items.map((v) => (
        <button
          key={v}
          type="button"
          onClick={() => onPick(v)}
          className="press rounded-full border border-border bg-secondary/50 px-2 py-0.5 text-[11px] text-foreground transition-colors hover:border-primary hover:text-primary"
        >
          {v}
        </button>
      ))}
      <button
        type="button"
        onClick={onClear}
        aria-label="Очистить историю"
        className="rounded-full p-0.5 text-muted-foreground hover:text-foreground"
      >
        <X className="h-3 w-3" />
      </button>
    </div>
  );
}
