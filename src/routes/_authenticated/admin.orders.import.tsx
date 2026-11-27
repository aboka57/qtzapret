import { useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { FileUp } from "lucide-react";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { useI18n } from "@/lib/i18n";
import { extractOrdersAI, type AiOrder } from "@/lib/import-ai.functions";
import { chunkText, type Grid, normalizeDate, readFileToText } from "@/lib/import-files";
import { logAction, todayISO } from "@/lib/orders";

export const Route = createFileRoute("/_authenticated/admin/orders/import")({
  staticData: { sitemap: false },
  head: () => ({
    meta: [
      { title: "Массовый импорт приказов — QTZapret.kz" },
      { name: "description", content: "Загрузка пачки приказов из Excel, Word или текста с предпросмотром и проверкой ошибок." },
      { property: "og:title", content: "Массовый импорт приказов — QTZapret.kz" },
      { property: "og:description", content: "Импорт приказов из CSV-файла." },
    ],
  }),
  component: ImportPage,
});

type Row = {
  number: string;
  order_date: string;
  title: string;
  full_text: string;
  valid_to: string;
  stations_to: string[];
  cargo_names: string[];
  error?: string;
};

const HEADER_HINT =
  "номер;дата;название;полный текст;действует до;станции назначения;грузы";

function gridToRows(grid: Grid): Row[] {
  const rows: Row[] = [];
  for (const cells of grid) {
    if (/^(номер|№|number|нөмір)/i.test(cells[0] ?? "")) continue;
    const row: Row = {
      number: (cells[0] ?? "").replace(/^№\s*/, ""),
      order_date: normalizeDate(cells[1] ?? ""),
      title: cells[2] ?? "",
      full_text: cells[3] ?? "",
      valid_to: normalizeDate(cells[4] ?? ""),
      stations_to: (cells[5] ?? "").split(/[,\n]/).map((s) => s.trim()).filter(Boolean),
      cargo_names: (cells[6] ?? "").split(/[,\n]/).map((s) => s.trim()).filter(Boolean),
    };
    if (!row.number || !row.title) {
      row.error = "нет номера или названия";
    } else if (row.order_date && !/^\d{4}-\d{2}-\d{2}$/.test(row.order_date)) {
      row.error = "дата должна быть ГГГГ-ММ-ДД или ДД.ММ.ГГГГ";
    } else if (row.valid_to && !/^\d{4}-\d{2}-\d{2}$/.test(row.valid_to)) {
      row.error = "«действует до» должна быть ГГГГ-ММ-ДД или ДД.ММ.ГГГГ";
    }
    rows.push(row);
  }
  return rows;
}

function ImportPage() {
  const { t } = useI18n();
  const { isStaff } = useAuth();
  const qc = useQueryClient();
  const [text, setText] = useState("");
  const [rows, setRows] = useState<Row[]>([]);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState<string | null>(null);
  const extract = useServerFn(extractOrdersAI);

  if (!isStaff) return <p className="text-sm text-muted-foreground">{t("noAccess")}</p>;

  const smartParse = async (source: string) => {
    const chunks = chunkText(source);
    const found: AiOrder[] = [];
    let failed = 0;
    for (let i = 0; i < chunks.length; i++) {
      setProgress(`Распознаю приказы: часть ${i + 1} из ${chunks.length}, найдено ${found.length}`);
      const res = await extract({ data: { text: chunks[i]! } });
      if (res.error) {
        failed++;
        if (res.error.includes("кредит") || res.error.includes("доступа")) {
          toast.error(res.error);
          break;
        }
      }
      found.push(...res.orders);
    }
    const parsed = gridToRows(
      found.map((o) => [o.number, o.order_date, o.title, o.full_text, o.valid_to, o.stations_to.join(", "), o.cargo_names.join(", ")]),
    );
    setRows(parsed);
    if (failed) toast.warning(`Не удалось разобрать частей файла: ${failed}`);
    if (!parsed.length) toast.error("В файле не найдено приказов");
    else toast.success(`Найдено приказов: ${parsed.length}`);
  };

  const run = async (fn: () => Promise<void>) => {
    setBusy(true);
    try {
      await fn();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Не удалось прочитать файл");
    } finally {
      setBusy(false);
      setProgress(null);
    }
  };

  const parse = () => run(() => smartParse(text));

  const onFile = (file: File) => {
    if (file.size > 20 * 1024 * 1024) {
      toast.error("Файл больше 20 МБ");
      return;
    }
    void run(async () => {
      setProgress("Читаю файл…");
      const content = await readFileToText(file);
      if (!content.trim()) throw new Error("Файл пустой или не содержит текста");
      await smartParse(content);
    });
  };

  const importAll = async () => {
    const ok = rows.filter((r) => !r.error);
    if (!ok.length) {
      toast.error("Нет корректных строк для импорта");
      return;
    }
    setBusy(true);
    try {
      const { data: auth } = await supabase.auth.getUser();
      const payload = ok.map((r) => ({
        number: r.number,
        order_date: r.order_date || null,
        title: r.title,
        full_text: r.full_text,
        valid_to: r.valid_to || null,
        validity_kind: r.valid_to ? "range" : "unspecified",
        valid_from: r.valid_to ? todayISO() : null,
        stations_to: r.stations_to,
        cargo_names: r.cargo_names,
        created_by: auth.user?.id ?? null,
      }));
      const { error } = await supabase.from("orders").insert(payload as never);
      if (error) throw error;
      await logAction({ action: "bulk_import", details: { count: ok.length } });
      toast.success(`Импортировано приказов: ${ok.length}`);
      setRows([]);
      setText("");
      void qc.invalidateQueries({ queryKey: ["orders"] });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Ошибка импорта");
    } finally {
      setBusy(false);
    }
  };

  const okCount = rows.filter((r) => !r.error).length;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-lg font-semibold text-foreground">Массовый импорт приказов</h1>
        <Button asChild variant="outline" size="sm">
          <Link to="/admin/orders">Назад к приказам</Link>
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Файл или текст</CardTitle>
          <p className="text-xs text-muted-foreground">
            Формат строки (разделитель — «;» или табуляция, станции и грузы внутри ячейки — через запятую):
          </p>
          <p className="font-mono text-[11px] text-muted-foreground">{HEADER_HINT}</p>
          <p className="text-xs text-muted-foreground">
            Загрузите Excel, Word (.docx) или текстовый файл в любом виде — таблица с любыми колонками, телеграммы или сплошной текст. Сайт сам найдёт каждый приказ: номер, даты, станции, грузы и полный текст. Проверьте список перед сохранением.
          </p>
        </CardHeader>
        <CardContent className="space-y-3">
          <input
            type="file"
            accept=".csv,.txt,.tsv,.xlsx,.xls,.ods,.docx"
            disabled={busy}
            className="text-sm text-muted-foreground"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) void onFile(f);
              e.target.value = "";
            }}
          />
          <Textarea
            rows={8}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder={"123;2026-01-15;О запрете ввоза зерна;Полный текст приказа…;2026-06-01;Алматы-1, Астана;зерно, пшеница"}
            className="font-mono text-xs"
          />
          <Button onClick={parse} disabled={busy || !text.trim()} className="press">
            Распознать приказы
          </Button>
          {progress && <p className="text-xs text-muted-foreground">{progress}</p>}
        </CardContent>
      </Card>

      {rows.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">
              Предпросмотр: {rows.length} строк, корректных — {okCount}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            <div className="max-h-96 space-y-1 overflow-auto">
              {rows.map((r, i) => (
                <div
                  key={i}
                  className={`flex flex-wrap items-center gap-2 rounded-lg border px-3 py-2 text-sm ${
                    r.error ? "border-ban/50 bg-ban-soft" : "border-border"
                  }`}
                >
                  <span className="font-mono text-xs font-bold text-primary">№ {r.number || "—"}</span>
                  <span className="text-xs text-muted-foreground">{r.order_date || "без даты"}</span>
                  <span className="flex-1 truncate text-foreground">{r.title || "—"}</span>
                  {r.stations_to.length > 0 && (
                    <span className="text-[11px] text-muted-foreground">→ {r.stations_to.join(", ")}</span>
                  )}
                  {r.error && <span className="text-xs font-medium text-ban">{r.error}</span>}
                </div>
              ))}
            </div>
            <Button onClick={importAll} disabled={busy || okCount === 0} className="press glow-ring">
              <FileUp className="mr-2 h-4 w-4" />
              {busy ? "Состав следует по маршруту…" : `Импортировать ${okCount} приказов`}
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
