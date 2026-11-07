import { useQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { AlertTriangle, Ban, CheckCircle2, Info, Layers, ShieldQuestion } from "lucide-react";
import { useEffect, useState } from "react";

import { AutocompleteInput } from "@/components/AutocompleteInput";
import { DatePicker } from "@/components/DatePicker";
import { OrderCarousel } from "@/components/OrderCarousel";
import { RecentChips } from "@/components/RecentChips";
import { useRecentSearches } from "@/hooks/useRecentSearches";
import { TrainLoaderMini } from "@/components/TrainLoader";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { OPERATIONS, resolveResult, type ResultKind } from "@/lib/domain";
import { useI18n } from "@/lib/i18n";
import { checkRestrictions, fetchReference, suggestCargos, suggestStations, type Order, type Suggestion } from "@/lib/orders";

export const Route = createFileRoute("/_authenticated/check")({
  staticData: { sitemap: false },
  validateSearch: (search: Record<string, unknown>): { number?: string; station?: string } => ({
    ...(typeof search["number"] === "string" && search["number"] ? { number: search["number"] } : {}),
    ...(typeof search["station"] === "string" && search["station"] ? { station: search["station"] } : {}),
  }),
  head: () => ({
    meta: [
      { title: "Полная проверка ограничений — QTZapret.kz" },
      {
        name: "description",
        content:
          "Проверка запретов, разрешений и согласований по станции, роду вагона, грузу и виду операции в базе приказов КТЖ.",
      },
      { property: "og:title", content: "Полная проверка ограничений — QTZapret.kz" },
      { property: "og:description", content: "Проверьте, есть ли запрет или требуется согласование." },
    ],
  }),
  component: CheckPage,
});

const EMPTY = {
  number: "",
  station_to: "",
  wagon_kind: "",
  wagon_type: "",
  cargo: "",
  cargo_code: "",
  consignee: "",
  consignor: "",
  operation: "",
  date: "",
};

function ResultBanner({ kind, count }: { kind: ResultKind; count: number }) {
  const { t } = useI18n();
  const base = "stamp-slam rounded-xl border p-5";
  if (kind === "none") {
    return (
      <div className={`${base} border-permit/40 bg-permit-soft`}>
        <div className="flex items-center gap-2 text-permit">
          <CheckCircle2 className="h-7 w-7" />
          <h2 className="text-2xl font-bold tracking-wide">{t("resultNoneTitle")}</h2>
        </div>
        <p className="mt-2 text-sm text-foreground">{t("resultNoneText")}</p>
        <p className="mt-2 flex items-start gap-2 text-xs text-muted-foreground">
          <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          {t("resultNoneWarn")}
        </p>
      </div>
    );
  }
  if (kind === "ban") {
    return (
      <div className={`${base} border-ban/40 bg-ban-soft`}>
        <div className="flex items-center gap-2 text-ban">
          <Ban className="h-7 w-7" />
          <h2 className="text-2xl font-bold tracking-wide">{t("resultBanTitle")}</h2>
        </div>
        <p className="mt-2 text-sm text-foreground">
          {t("ordersFound")}: {count}
        </p>
      </div>
    );
  }
  if (kind === "approval") {
    return (
      <div className={`${base} border-approval/40 bg-approval-soft`}>
        <div className="flex items-center gap-2 text-approval">
          <ShieldQuestion className="h-7 w-7" />
          <h2 className="text-2xl font-bold tracking-wide">{t("resultApprovalTitle")}</h2>
        </div>
        <p className="mt-2 text-sm text-foreground">
          {t("ordersFound")}: {count}
        </p>
      </div>
    );
  }
  return (
    <div className={`${base} border-approval/40 bg-approval-soft`}>
      <div className="flex items-center gap-2 text-approval">
        <Layers className="h-7 w-7" />
        <h2 className="text-2xl font-bold tracking-wide">{t("resultMultiTitle")}</h2>
      </div>
      <p className="mt-2 text-sm text-foreground">{t("resultMultiText")}</p>
    </div>
  );
}

function CheckPage() {
  const { t, lang } = useI18n();
  const search = Route.useSearch();
  const [form, setForm] = useState({
    ...EMPTY,
    number: search.number ?? "",
    station_to: search.station ?? "",
  });
  const [result, setResult] = useState<Order[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [didYouMean, setDidYouMean] = useState<Suggestion[]>([]);

  const { data: stations = [] } = useQuery({ queryKey: ["ref", "stations"], queryFn: () => fetchReference("stations") });
  const { data: cargos = [] } = useQuery({ queryKey: ["ref", "cargos"], queryFn: () => fetchReference("cargos") });
  const { data: wagons = [] } = useQuery({
    queryKey: ["ref", "wagon_types"],
    queryFn: () => fetchReference("wagon_types"),
  });

  const recentStations = useRecentSearches("station");
  const recentNumbers = useRecentSearches("number");

  useEffect(() => {
    const saved = window.sessionStorage.getItem("qtz-quick-search");
    if (!saved) return;
    window.sessionStorage.removeItem("qtz-quick-search");
    try {
      const parsed = JSON.parse(saved) as { number?: unknown; station?: unknown };
      setForm((current) => ({
        ...current,
        number: typeof parsed.number === "string" ? parsed.number : current.number,
        station_to: typeof parsed.station === "string" ? parsed.station : current.station_to,
      }));
    } catch {
      // Ignore invalid browser history data.
    }
  }, []);

  const set = (key: keyof typeof EMPTY) => (v: string) => setForm((f) => ({ ...f, [key]: v }));

  const run = async () => {
    setBusy(true);
    setDidYouMean([]);
    recentStations.add(form.station_to);
    recentNumbers.add(form.number);
    try {
      const found = await checkRestrictions(form);
      setResult(found);
      // Если ничего не найдено — пробуем предложить похожие названия (опечатки).
      if (found.length === 0) {
        if (form.station_to.trim().length >= 3) {
          setDidYouMean(await suggestStations(form.station_to.trim()));
        } else if (form.cargo.trim().length >= 3) {
          setDidYouMean(await suggestCargos(form.cargo.trim()));
        }
      }
    } finally {
      setBusy(false);
    }
  };

  const highlightTerms = [form.station_to, form.cargo, form.number, form.consignee, form.consignor].filter(Boolean);

  const field = (
    key: keyof typeof EMPTY,
    label: string,
    list?: string[],
    recent?: ReturnType<typeof useRecentSearches>,
  ) => (
    <div className="space-y-1.5">
      <Label className="text-xs font-medium text-muted-foreground">{label}</Label>
      <Input
        value={form[key]}
        list={list ? `list-${key}` : undefined}
        onChange={(e) => set(key)(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter") void run();
        }}
      />
      {list ? (
        <datalist id={`list-${key}`}>
          {list.slice(0, 400).map((v) => (
            <option key={v} value={v} />
          ))}
        </datalist>
      ) : null}
      {recent ? <RecentChips items={recent.items} onPick={set(key)} onClear={recent.clear} /> : null}
    </div>
  );

  return (
    <div className="space-y-6">
      <Card className="panel">
        <CardHeader>
          <CardTitle className="chrome-text text-lg">{t("nav_check")}</CardTitle>
          <p className="text-xs text-muted-foreground">{t("hintMultiCondition")}</p>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {field("number", "Номер приказа", undefined, recentNumbers)}
            <div className="space-y-1.5">
              <Label className="text-xs font-medium text-muted-foreground">{t("stationTo")}</Label>
              <AutocompleteInput
                value={form.station_to}
                onChange={set("station_to")}
                onEnter={() => void run()}
                options={stations.map((s) => s.name)}
                fetchSuggestions={suggestStations}
              />
              <RecentChips items={recentStations.items} onPick={set("station_to")} onClear={recentStations.clear} />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs font-medium text-muted-foreground">{t("cargo")}</Label>
              <AutocompleteInput
                value={form.cargo}
                onChange={set("cargo")}
                onEnter={() => void run()}
                options={cargos.map((c) => c.name)}
                fetchSuggestions={suggestCargos}
              />
            </div>
            {field("cargo_code", t("cargoCode"), cargos.map((c) => c.code ?? "").filter(Boolean))}
            {field("wagon_kind", t("wagonKind"), wagons.map((w) => w.name))}
            {field("wagon_type", t("wagonType"), wagons.map((w) => w.name))}
            {field("consignee", t("consignee"))}
            {field("consignor", t("consignor"))}
            <div className="space-y-1.5">
              <Label className="text-xs font-medium text-muted-foreground">{t("operation")}</Label>
              <select
                value={form.operation}
                onChange={(e) => set("operation")(e.target.value)}
                className="h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm"
              >
                <option value="">—</option>
                {OPERATIONS.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label[lang]}
                  </option>
                ))}
              </select>
            </div>
            <DatePicker label={t("date")} value={form.date} onChange={set("date")} />
          </div>
          <div className="flex items-center gap-2">
            <Button onClick={run} disabled={busy} className="press glow-ring">
              <span className={busy ? "train-depart inline-block" : "inline-block"}>{t("check")}</span>
            </Button>
            <Button
              variant="outline"
              className="press"
              onClick={() => {
                setForm({ ...EMPTY });
                setResult(null);
              }}
            >
              {t("reset")}
            </Button>
            {busy && <TrainLoaderMini label="состав проверяет маршрут…" />}
          </div>
        </CardContent>
      </Card>

      {result && !busy && (
        <div className="space-y-4">
          <ResultBanner kind={resolveResult(result)} count={result.length} />
          {result.length === 0 && didYouMean.length > 0 && (
            <div className="panel rounded-xl border border-border p-4">
              <p className="text-sm font-medium text-foreground">Возможно, вы имели в виду:</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {didYouMean.map((s) => (
                  <button
                    key={s.name}
                    type="button"
                    className="press rounded-full border border-primary/40 bg-primary/10 px-3 py-1 text-xs text-foreground hover:bg-primary/20"
                    onClick={() => {
                      if (form.station_to.trim()) set("station_to")(s.name);
                      else set("cargo")(s.name);
                    }}
                  >
                    {s.name}
                  </button>
                ))}
              </div>
              <p className="mt-2 text-xs text-muted-foreground">
                Нажмите на вариант, затем повторите проверку. Также посмотрите вкладку «Общие ограничения».
              </p>
            </div>
          )}
          {result.length > 0 && <OrderCarousel orders={result} highlight={highlightTerms} />}
          {result.length > 0 && (
            <p className="flex items-start gap-2 text-xs text-muted-foreground">
              <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              Проверьте полный текст каждого приказа: возможны исключения по грузам, вагонам и станциям.
            </p>
          )}
        </div>
      )}
    </div>
  );
}
