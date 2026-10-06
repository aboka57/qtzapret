import { useEffect, useRef, useState } from "react";

import { Input } from "@/components/ui/input";
import type { Suggestion } from "@/lib/orders";

type Props = {
  value: string;
  onChange: (v: string) => void;
  onEnter?: () => void;
  placeholder?: string;
  /** Локальный список вариантов (справочник). */
  options: string[];
  /** Нечёткие подсказки с сервера при опечатках. */
  fetchSuggestions?: (q: string) => Promise<Suggestion[]>;
};

export function AutocompleteInput({ value, onChange, onEnter, placeholder, options, fetchSuggestions }: Props) {
  const [open, setOpen] = useState(false);
  const [remote, setRemote] = useState<Suggestion[]>([]);
  const [active, setActive] = useState(-1);
  const boxRef = useRef<HTMLDivElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const q = value.trim().toLowerCase();
  const local = q
    ? options.filter((o) => o.toLowerCase().includes(q)).slice(0, 8)
    : [];

  useEffect(() => {
    if (!fetchSuggestions || q.length < 3 || local.length > 0) {
      setRemote([]);
      return;
    }
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      void fetchSuggestions(value.trim()).then(setRemote);
    }, 250);
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  useEffect(() => {
    const close = (e: MouseEvent) => {
      if (!boxRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);

  const items: { label: string; hint?: string }[] =
    local.length > 0
      ? local.map((l) => ({ label: l }))
      : remote.map((r) => ({ label: r.name, hint: r.code ?? undefined }));

  const pick = (v: string) => {
    onChange(v);
    setOpen(false);
    setActive(-1);
  };

  return (
    <div ref={boxRef} className="relative">
      <Input
        value={value}
        placeholder={placeholder}
        autoComplete="off"
        onChange={(e) => {
          onChange(e.target.value);
          setOpen(true);
          setActive(-1);
        }}
        onFocus={() => setOpen(true)}
        onKeyDown={(e) => {
          if (e.key === "ArrowDown" && items.length) {
            e.preventDefault();
            setActive((a) => (a + 1) % items.length);
          } else if (e.key === "ArrowUp" && items.length) {
            e.preventDefault();
            setActive((a) => (a - 1 + items.length) % items.length);
          } else if (e.key === "Enter") {
            if (active >= 0 && items[active]) {
              e.preventDefault();
              pick(items[active]!.label);
            } else {
              setOpen(false);
              onEnter?.();
            }
          } else if (e.key === "Escape") {
            setOpen(false);
          }
        }}
      />
      {open && items.length > 0 && (
        <ul className="glass-strong absolute z-50 mt-1 max-h-64 w-full overflow-auto rounded-lg border border-border p-1 shadow-lg">
          {items.map((it, i) => (
            <li key={`${it.label}-${i}`}>
              <button
                type="button"
                onMouseDown={(e) => {
                  e.preventDefault();
                  pick(it.label);
                }}
                onMouseEnter={() => setActive(i)}
                className={`flex w-full items-center justify-between gap-2 rounded-md px-2 py-1.5 text-left text-sm ${
                  i === active ? "bg-primary/20 text-foreground" : "text-foreground/90"
                }`}
              >
                <span className="truncate">{it.label}</span>
                {it.hint && <span className="font-mono text-[10px] text-muted-foreground">{it.hint}</span>}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
