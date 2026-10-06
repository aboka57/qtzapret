import { useNavigate } from "@tanstack/react-router";
import { Search } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";
import { formatDate } from "@/lib/domain";
import type { Order } from "@/lib/orders";

/** Глобальный поиск по приказам: ⌘K / Ctrl+K из любой страницы. */
export function CommandPalette() {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const [results, setResults] = useState<Order[]>([]);
  const [busy, setBusy] = useState(false);
  const [active, setActive] = useState(0);
  const navigate = useNavigate();
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((v) => !v);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    if (!open) return;
    const query = q.trim();
    if (query.length < 2) {
      setResults([]);
      return;
    }
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(async () => {
      setBusy(true);
      const like = `%${query.replace(/[%_]/g, "")}%`;
      const { data } = await supabase
        .from("orders")
        .select("*")
        .or(`number.ilike.${like},title.ilike.${like},search_text.ilike.${like}`)
        .order("created_at", { ascending: false })
        .limit(8);
      setResults(data ?? []);
      setActive(0);
      setBusy(false);
    }, 200);
  }, [q, open]);

  const go = (o: Order) => {
    setOpen(false);
    setQ("");
    setResults([]);
    void navigate({ to: "/orders/$id", params: { id: o.id } });
  };

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[100] flex items-start justify-center bg-black/60 p-4 pt-[15vh]"
      onClick={() => setOpen(false)}
    >
      <div
        className="glass-strong w-full max-w-xl rounded-xl border border-border shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-2 border-b border-border px-3">
          <Search className="h-4 w-4 text-muted-foreground" />
          <Input
            autoFocus
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Номер приказа, станция, груз…"
            className="border-0 bg-transparent focus-visible:ring-0"
            onKeyDown={(e) => {
              if (e.key === "Escape") setOpen(false);
              else if (e.key === "ArrowDown") {
                e.preventDefault();
                setActive((a) => Math.min(a + 1, results.length - 1));
              } else if (e.key === "ArrowUp") {
                e.preventDefault();
                setActive((a) => Math.max(a - 1, 0));
              } else if (e.key === "Enter" && results[active]) {
                go(results[active]!);
              }
            }}
          />
          <kbd className="rounded border border-border px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">ESC</kbd>
        </div>
        <div className="max-h-80 overflow-auto p-1">
          {busy && <p className="px-3 py-2 font-mono text-xs text-primary signal-live">ищем по путям…</p>}
          {!busy && q.trim().length >= 2 && results.length === 0 && (
            <p className="px-3 py-3 text-sm text-muted-foreground">Ничего не найдено</p>
          )}
          {results.map((o, i) => (
            <button
              key={o.id}
              type="button"
              onClick={() => go(o)}
              onMouseEnter={() => setActive(i)}
              className={`flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left ${
                i === active ? "bg-primary/20" : ""
              }`}
            >
              <span className="font-mono text-xs font-bold text-primary">№ {o.number}</span>
              <span className="text-[11px] text-muted-foreground">{formatDate(o.order_date)}</span>
              <span className="flex-1 truncate text-sm text-foreground">{o.title}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
