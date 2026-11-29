import { useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { FileUp } from "lucide-react";
import { useRef, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { ImportOrderReview } from "@/components/ImportOrderReview";
import { TrainLoaderMini } from "@/components/TrainLoader";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { useI18n } from "@/lib/i18n";
import { extractOrdersAI, recognizePdfPage } from "@/lib/import-ai.functions";
import { chunkText, readFileToText } from "@/lib/import-files";
import { cleanOrder, orderErrors, toOrderInsert, type ImportRow } from "@/lib/import-schema";
import { logAction } from "@/lib/orders";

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
  const [pendingChunks, setPendingChunks] = useState<string[]>([]);
  const [reviewed, setReviewed] = useState(false);
  const extract = useServerFn(extractOrdersAI);
  const recognize = useServerFn(recognizePdfPage);
  if (!isStaff) return <p className="text-sm text-muted-foreground">{t("noAccess")}</p>;

  const parseChunks = async (chunks: string[], base: ImportRow[] = []) => {
    let found = [...base];
    for (let i = 0; i < chunks.length; i++) {
      const chunk = chunks[i];
      if (!chunk) continue;
      if (stopRef.current) { setPendingChunks(chunks.slice(i)); return; }
      setProgress(`Распознаю часть ${i + 1} из ${chunks.length} · Найдено: ${found.length}`);
      const result = await extract({ data: { text: chunk } });
      if (result.error) {
        setProblem(result.error);
        setPendingChunks(chunks.slice(i));
        return;
      }
      for (const value of result.orders) {
        const order = cleanOrder(value);
        if (!found.some((o) => o.number === order.number && o.order_date === order.order_date && o.full_text.replace(/\s+/g, " ") === order.full_text.replace(/\s+/g, " "))) {
          found.push({ ...order, id: crypto.randomUUID(), selected: true, saved: false });
        }
      }
      setRows([...found]);
      setPendingChunks(chunks.slice(i + 1));
    }
    if (!found.length) setProblem("Не найдено приказов. Проверьте извлечённый текст документа.");
  };

  const run = async (fn: () => Promise<void>) => {
    setBusy(true); setProblem(""); setReviewed(false); stopRef.current = false;
    try { await fn(); }
    catch (error) { setProblem(error instanceof Error ? error.message : "Не удалось прочитать документ"); }
    finally { setBusy(false); setProgress(""); }
  };
  const onFile = (file: File) => void run(async () => {
    setFilename(file.name); setRows([]); setPendingChunks([]); setText("");
    setProgress("Читаю документ…");
    const content = await readFileToText(file, async (image) => {
      if (stopRef.current) throw new Error("Чтение остановлено. Чтобы прочитать весь файл, загрузите его повторно.");
      return (await recognize({ data: { image } })).text;
    }, setProgress);
    setText(content);
    const chunks = chunkText(content);
    setPendingChunks(chunks);
    await parseChunks(chunks);
  });
  const parseText = () => void run(async () => {
    const chunks = chunkText(text);
    setRows([]); setPendingChunks(chunks);
    await parseChunks(chunks);
  });
  const importAll = async () => {
    const selected = rows.filter((r) => r.selected && !r.saved && !orderErrors(r).length);
    if (!reviewed || pendingChunks.length || !selected.length) return;
    setBusy(true); setProblem("");
    let saved = 0;
    try {
      const { data: auth, error: authError } = await supabase.auth.getUser();
      if (authError || !auth.user) throw new Error("Войдите в аккаунт повторно");
      for (let start = 0; start < selected.length; start += 50) {
        const batch = selected.slice(start, start + 50);
        setProgress(`Сохраняю: ${start + 1}–${Math.min(start + 50, selected.length)} из ${selected.length}`);
        // Stable per-preview IDs make retries safe after a partially saved batch.
        const { error } = await supabase.from("orders").upsert(
          batch.map((r) => toOrderInsert(cleanOrder(r), r.id, auth.user?.id ?? "")),
          { onConflict: "id", ignoreDuplicates: true },
        );
        if (error) throw new Error("Не удалось сохранить приказы. Уже сохранённые записи отмечены, повторная попытка не создаст копий.");
        const ids = new Set(batch.map((r) => r.id));
        setRows((prev) => prev.map((r) => ids.has(r.id) ? { ...r, saved: true } : r));
        saved += batch.length;
      }
      await logAction({ action: "bulk_import", details: { count: saved, filename } });
      toast.success(`Сохранено: ${saved}. Пропущено: ${rows.filter((r) => !r.selected || orderErrors(r).length).length}`);
    } catch (error) { setProblem(error instanceof Error ? error.message : "Ошибка сохранения"); }
    finally {
      setBusy(false); setProgress("");
      void qc.invalidateQueries({ queryKey: ["orders"] });
      void qc.invalidateQueries({ queryKey: ["site-stats"] });
    }
  };
  const validCount = rows.filter((r) => r.selected && !r.saved && !orderErrors(r).length).length;
  const errorCount = rows.filter((r) => !r.saved && orderErrors(r).length).length;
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
          <span className="text-xs text-muted-foreground">PDF · Word · Excel · TXT · CSV · до 20 МБ</span>
        </div>
        {filename && <p className="break-all text-xs text-muted-foreground">{filename}</p>}
        <details className="text-sm">
          <summary className="cursor-pointer text-muted-foreground">{text ? "Текст документа" : "Вставить текст"}</summary>
          <Textarea aria-label="Текст документа" rows={10} value={text} disabled={busy} onChange={(e) => { setText(e.target.value); setReviewed(false); }} className="mt-3 font-mono text-xs" />
          <Button className="mt-3" variant="outline" disabled={busy || !text.trim()} onClick={parseText}>Распознать текст</Button>
        </details>
        {busy && <div className="space-y-3" role="status"><TrainLoaderMini label={progress} /><Button size="sm" variant="outline" onClick={() => { stopRef.current = true; }}>Остановить после текущей части</Button></div>}
        {problem && <p role="alert" className="break-words text-sm text-ban">{problem}</p>}
        {pendingChunks.length > 0 && !busy && <div className="flex flex-wrap items-center gap-3">
          <span className="text-xs text-muted-foreground">Не прочитано частей: {pendingChunks.length}</span>
          <Button size="sm" variant="outline" onClick={() => void run(() => parseChunks(pendingChunks, rows))}>Продолжить распознавание</Button>
        </div>}
      </section>
      {rows.length > 0 && <section className="space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2"><h2 className="font-semibold">Найдено приказов: {rows.length}</h2>
          <span className="text-xs text-muted-foreground">К сохранению: {validCount} · С ошибками: {errorCount} · Сохранено: {savedCount}</span>
        </div>
        <div className="space-y-2">{rows.map((row, index) => <ImportOrderReview key={row.id} row={row} index={index} disabled={busy} onChange={(updated) => {
          setRows((prev) => prev.map((r) => r.id === updated.id ? updated : r)); setReviewed(false);
        }} />)}</div>
        <label className="flex items-center gap-2 text-sm"><Checkbox checked={reviewed} disabled={busy || pendingChunks.length > 0} onCheckedChange={(v) => setReviewed(v === true)} />Данные и полный текст проверены</label>
        <Button disabled={busy || !reviewed || !validCount || pendingChunks.length > 0} onClick={() => void importAll()}><FileUp className="mr-2 h-4 w-4" />Сохранить {validCount} приказов</Button>
      </section>}
    </div>
  );
}
