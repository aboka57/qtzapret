import { CalendarIcon, X } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Label } from "@/components/ui/label";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";

function toISO(d: Date) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function fromISO(v: string): Date | undefined {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(v)) return undefined;
  const d = new Date(`${v}T00:00:00`);
  return Number.isNaN(d.getTime()) ? undefined : d;
}

export function formatRu(v: string) {
  const d = fromISO(v);
  if (!d) return "";
  return d.toLocaleDateString("ru-RU", { day: "2-digit", month: "2-digit", year: "numeric" });
}

/** Дата выбирается только через календарь — свободный ввод невозможен. */
export function DatePicker({
  label,
  value,
  onChange,
  placeholder = "дд.мм.гггг",
  error,
  className,
}: {
  label?: string | undefined;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string | undefined;
  error?: boolean | undefined;
  className?: string | undefined;
}) {
  const [open, setOpen] = useState(false);
  const selected = fromISO(value);

  return (
    <div className={cn("space-y-1.5", className)}>
      {label ? <Label className="text-xs font-medium text-muted-foreground">{label}</Label> : null}
      <div className="flex items-center gap-1">
        <Popover open={open} onOpenChange={setOpen}>
          <PopoverTrigger asChild>
            <Button
              type="button"
              variant="outline"
              className={cn(
                "press h-9 w-full justify-start border-border bg-secondary/40 font-mono text-xs font-normal",
                !selected && "text-muted-foreground",
                error && "anim-shake border-ban text-ban",
              )}
            >
              <CalendarIcon className="mr-2 h-3.5 w-3.5 shrink-0 text-primary" />
              {selected ? formatRu(value) : placeholder}
            </Button>
          </PopoverTrigger>
          <PopoverContent align="start" className="glass-strong w-auto p-0">
            <Calendar
              mode="single"
              captionLayout="dropdown"
              startMonth={new Date(2000, 0)}
              endMonth={new Date(new Date().getFullYear() + 10, 11)}
              defaultMonth={selected ?? new Date()}
              {...(selected ? { selected } : {})}
              onSelect={(d: Date | undefined) => {
                if (d) onChange(toISO(d));
                setOpen(false);
              }}
            />
          </PopoverContent>
        </Popover>
        {value ? (
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="h-9 w-9 shrink-0 text-muted-foreground"
            onClick={() => onChange("")}
            aria-label="Очистить дату"
          >
            <X className="h-3.5 w-3.5" />
          </Button>
        ) : null}
      </div>
    </div>
  );
}
