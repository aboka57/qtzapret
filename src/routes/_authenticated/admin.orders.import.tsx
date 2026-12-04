import { useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { FileUp } from "lucide-react";
import { useRef, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { ImportOrderReview } from "@/components/ImportOrderReview";
import { ImportTableMapping } from "@/components/ImportTableMapping";
import { TrainLoaderMini } from "@/components/TrainLoader";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { useI18n } from "@/lib/i18n";
import { readFileDocument } from "@/lib/import-files";
import { parseLocalText, parseTable, prepareTable, type ImportTable } from "@/lib/import-local";
import { cleanOrder, importRowErrors, toOrderInsert, type ImportRow } from "@/lib/import-schema";
import { findOrderDuplicates, logAction } from "@/lib/orders";
import { markLocalOrderDuplicates } from "@/lib/order-duplicates";

export const Route = createFileRoute("/_authenticated/admin/orders/import")({
  staticData: { sitemap: false },
  head: () => ({ meta: [
    { title: "Импорт приказов из документов — QTZapret.kz" },
    { name: "description", content: "Распознавание приказов из PDF, Excel, Word и текстовых файлов с проверкой перед сохранением." },
    { property: "og:title", content: "Импорт приказов из документов — QTZapret.kz" },
    { property: "og:description", content: "Чтение PDF и сканов, таблиц Excel и Word, проверка данных приказов." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" },
  ] }),
  component: ImportPage,
});

function ImportPage() {
  const { t } = useI18n();
  const { isStaff } = useAuth();
  const qc = useQueryClient();
  const inputRef = useRef<HTMLInputElement>(null);
  const stopRef = useRef(false);
  const [text, setText] = useState("");
  const [filename, setFilename] = useState("");
  const [rows, setRows] = useState<ImportRow[]>([]);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState("");
  const [problem, setProblem] = useState("");
  const [tables, setTables] = useState<ImportTable[]>([]);
  const [mappingDirty, setMappingDirty] = useState(false);
  const [reviewed, setReviewed] = useState(false);
  if (!isStaff) return <p className="text-sm text-muted-foreground">{t("noAccess")}</p>;

  const parseDocument = (source: string, sourceTables: ImportTable[], preserved: ImportRow[] = []) => {
    const found: ImportRow[] = [...preserved];
    const values = [
      ...sourceTables.flatMap((table) => parseTable(table).map((order) => ({ order, origin: "table" as const }))),
      ...parseLocalText(source).map((order) => ({ order, origin: "text" as const })),
    ];
    for (const { order: value, origin } of values) {
      const order = cleanOrder(value);
      if (!found.some((o) => o.number === order.number && o.order_date === order.order_date && o.full_text === order.full_text)) {
        found.push({ ...order, id: crypto.randomUUID(), selected: true, saved: false, duplicate: null, origin });
      }
    }
    setRows(markLocalOrderDuplicates(found)); setReviewed(false); setMappingDirty(false);
    const unmapped = sourceTables.filter((t) => !t.mapping.some((s) => s === "number" || s === "full_text"));
    if (unmapped.length) {
      setMappingDirty(true);
      setProblem("Не определены колонки некоторых таблиц. Укажите номер или полный текст и примените колонки.");
    } else setProblem(found.length ? "" : "Не найдено приказов. Проверьте текст документа и колонки.");
  };

  const run = async (fn: () => Promise<void>) => {
    setBusy(true); setProblem(""); setReviewed(false); stopRef.current = false;
    try { await fn(); }
    catch (error) { setProblem(error instanceof Error ? error.message : "Не удалось прочитать документ"); }
    finally { setBusy(false); setProgress(""); }
  };
  const onFile = (file: File) => void run(async () => {
    setFilename(file.name); setRows([]); setTables([]); setText(""); setMappingDirty(false);
    setProgress("Читаю документ…");
    const content = await readFileDocument(file, undefined, (label) => {
      if (stopRef.current) throw new Error("Чтение остановлено. Загрузите файл повторно для полного чтения.");
      setProgress(label);
    });
    if (stopRef.current) throw new Error("Чтение остановлено. Загрузите файл повторно для полного чтения.");
    const sourceTables = content.tables.map((t) => prepareTable(t.name, t.grid));
    setTables(sourceTables);
    parseDocument(content.prose, sourceTables);
    // The File and its raw text are released after parsing; only reviewable orders remain.
    setText("");
  });
  const parseText = () => void run(async () => {
    setFilename(""); setTables([]); parseDocument(text, []);
  });
  const importAll = async () => {
    const selected = rows.filter((r) => r.selected && !r.saved && !importRowErrors(r).length);
    if (!reviewed || mappingDirty || !selected.length) return;
    setBusy(true); setProblem("");
    let saved = 0;
    let duplicatesSkipped = 0;
    try {
      const { data: auth, error: authError } = await supabase.auth.getUser();
      if (authError || !auth.user) throw new Error("Войдите в аккаунт повторно");
      const conflicts = await findOrderDuplicates(selected.map((row) => ({
        id: row.id,
        number: row.number,
        stations_to: row.stations_to,
        stations_from: row.stations_from,
        stations_any: row.stations_any,
        station_codes: row.station_codes,
      })));
      if (conflicts.length) {
        const byInput = new Map(conflicts.map((conflict) => [conflict.input_id, conflict]));
        setRows((prev) => prev.map((row) => {
          const conflict = byInput.get(row.id);
          return conflict ? {
            ...row,
            selected: false,
            duplicate: `Уже есть в базе: приказ №${conflict.order_number} с совпадающей станцией`,
          } : row;
        }));
        setReviewed(false);
        setProblem(`Найдено повторов: ${byInput.size}. Они исключены из импорта и не будут сохранены.`);
        return;
      }
      for (let start = 0; start < selected.length; start += 50) {
        const batch = selected.slice(start, start + 50);
        setProgress(`Сохраняю: ${start + 1}–${Math.min(start + 50, selected.length)} из ${selected.length}`);
        // Stable per-preview IDs make retries safe after a partially saved batch.
        const { error } = await supabase.from("orders").upsert(
          batch.map((r) => toOrderInsert(cleanOrder(r), r.id, auth.user?.id ?? "")),
          { onConflict: "id", ignoreDuplicates: true },
        );
        if (error?.code === "23505") {
          // A concurrent import may add a duplicate after the precheck. Save the rest one by one.
          for (const row of batch) {
            const { error: rowError } = await supabase.from("orders").upsert(
              [toOrderInsert(cleanOrder(row), row.id, auth.user?.id ?? "")],
              { onConflict: "id", ignoreDuplicates: true },
            );
            if (rowError?.code === "23505") {
              duplicatesSkipped += 1;
              setRows((prev) => prev.map((item) => item.id === row.id ? {
                ...item,
                selected: false,
                duplicate: "Повтор появился во время импорта: номер и станция уже есть в базе",
              } : item));
              continue;
            }
            if (rowError) throw new Error("Не удалось сохранить приказы. Уже сохранённые записи отмечены, повторная попытка не создаст копий.");
            setRows((prev) => prev.map((item) => item.id === row.id ? { ...item, saved: true } : item));
            saved += 1;
          }
          continue;
        }
        if (error) throw new Error("Не удалось сохранить приказы. Уже сохранённые записи отмечены, повторная попытка не создаст копий.");
        const ids = new Set(batch.map((r) => r.id));
        setRows((prev) => prev.map((r) => ids.has(r.id) ? { ...r, saved: true } : r));
        saved += batch.length;
      }
      await logAction({ action: "bulk_import", details: { count: saved, duplicates_skipped: duplicatesSkipped, filename } });
      if (filename) {
        setText(""); setTables([]);
      }
      toast.success(`Сохранено: ${saved}. Повторов пропущено: ${duplicatesSkipped}. Исходный файл не хранится.`);
    } catch (error) { setProblem(error instanceof Error ? error.message : "Ошибка сохранения"); }
    finally {
      setBusy(false); setProgress("");
      void qc.invalidateQueries({ queryKey: ["orders"] });
      void qc.invalidateQueries({ queryKey: ["site-stats"] });
    }
  };
  const validCount = rows.filter((r) => r.selected && !r.saved && !importRowErrors(r).length).length;
  const errorCount = rows.filter((r) => !r.saved && importRowErrors(r).length).length;
  const savedCount = rows.filter((r) => r.saved).length;
  return (
    <div className="min-w-0 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-lg font-semibold text-foreground">Импорт приказов</h1>
        <Button asChild variant="outline" size="sm"><Link to="/admin/orders">К приказам</Link></Button>
      </div>
      <section className="space-y-4 border-b border-border pb-6">
        <div className="flex flex-wrap items-center gap-3">
          <input ref={inputRef} type="file" className="hidden" aria-label="Файл с приказами" accept=".pdf,.docx,.xlsx,.xls,.ods,.csv,.tsv,.txt" disabled={busy}
            onChange={(e) => { const file = e.target.files?.[0]; if (file) onFile(file); e.target.value = ""; }} />
          <Button disabled={busy} onClick={() => inputRef.current?.click()}><FileUp className="mr-2 h-4 w-4" />Загрузить файл</Button>
          <span className="text-xs text-muted-foreground">PDF · Word · Excel · TXT · CSV · до 20 МБ · файл не сохраняется после чтения</span>
        </div>
        {filename && <p className="break-all text-xs text-muted-foreground">{filename}</p>}
        <details className="text-sm">
          <summary className="cursor-pointer text-muted-foreground">{text ? "Текст документа" : "Вставить текст"}</summary>
          <Textarea aria-label="Текст документа" rows={10} value={text} disabled={busy || savedCount > 0} onChange={(e) => { setText(e.target.value); setReviewed(false); setMappingDirty(true); }} className="mt-3 font-mono text-xs" />
          <Button className="mt-3" variant="outline" disabled={busy || savedCount > 0 || !text.trim()} onClick={parseText}>Распознать текст</Button>
        </details>
        {busy && <div className="space-y-3" role="status"><TrainLoaderMini label={progress} /><Button size="sm" variant="outline" onClick={() => { stopRef.current = true; }}>Остановить после текущей части</Button></div>}
        {problem && <p role="alert" className="break-words text-sm text-ban">{problem}</p>}
      </section>
      {tables.length > 0 && <ImportTableMapping tables={tables} disabled={busy || savedCount > 0} onChange={(next) => {
        setTables(next); setMappingDirty(true); setReviewed(false);
      }} onApply={() => void run(async () => {
        parseDocument("", tables, rows.filter((row) => row.origin === "text"));
      })} />}
      {rows.length > 0 && <section className="space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2"><h2 className="font-semibold">Найдено приказов: {rows.length}</h2>
          <span className="text-xs text-muted-foreground">К сохранению: {validCount} · С ошибками: {errorCount} · Сохранено: {savedCount}</span>
        </div>
        <div className="space-y-2">{rows.map((row, index) => <ImportOrderReview key={row.id} row={row} index={index} disabled={busy} onChange={(updated) => {
          setRows((prev) => markLocalOrderDuplicates(prev.map((r) => r.id === updated.id ? updated : r))); setReviewed(false);
        }} />)}</div>
        <label className="flex items-center gap-2 text-sm"><Checkbox checked={reviewed} disabled={busy || mappingDirty} onCheckedChange={(v) => setReviewed(v === true)} />Данные и полный текст проверены</label>
        <Button disabled={busy || !reviewed || !validCount || mappingDirty} onClick={() => void importAll()}><FileUp className="mr-2 h-4 w-4" />Сохранить {validCount} приказов</Button>
      </section>}
    </div>
  );
}
