import { useQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { AlertTriangle, Ban, CheckCircle2, Info, Layers, ShieldQuestion } from "lucide-react";
import { useState } from "react";

import { OrderCard } from "@/components/OrderCard";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { OPERATIONS, resolveResult, type ResultKind } from "@/lib/domain";
import { useI18n } from "@/lib/i18n";
import { checkRestrictions, fetchReference, type Order } from "@/lib/orders";

export const Route = createFileRoute("/_authenticated/check")({
  head: () => ({
    meta: [
      { title: "Проверка ограничений — Ktztrue.kz" },
      {
        name: "description",
        content:
          "Проверка запретов, разрешений и согласований по станции, роду вагона, грузу и виду операции в базе приказов КТЖ.",
      },
      { property: "og:title", content: "Проверка ограничений — Ktztrue.kz" },
      { property: "og:description", content: "Проверьте, есть ли запрет или требуется согласование." },
    ],
  }),
  component: CheckPage,
});

const EMPTY = {
  station_from: "",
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
  if (kind === "none") {
    return (
      <div className="rounded-xl border border-permit/30 bg-permit-soft p-5">
        <div className="flex items-center gap-2 text-permit">
          <CheckCircle2 className="h-6 w-6" />
          <h2 className="text-xl font-bold">{t("resultNoneTitle")}</h2>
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
      <div className="rounded-xl border border-ban/30 bg-ban-soft p-5">
        <div className="flex items-center gap-2 text-ban">
          <Ban className="h-6 w-6" />
          <h2 className="text-xl font-bold">{t("resultBanTitle")}</h2>
        </div>
        <p className="mt-2 text-sm text-foreground">
          {t("ordersFound")}: {count}
        </p>
      </div>
    );
  }
  if (kind === "approval") {
    return (
      <div className="rounded-xl border border-approval/30 bg-approval-soft p-5">
        <div className="flex items-center gap-2 text-approval">
          <ShieldQuestion className="h-6 w-6" />
          <h2 className="text-xl font-bold">{t("resultApprovalTitle")}</h2>
        </div>
        <p className="mt-2 text-sm text-foreground">
          {t("ordersFound")}: {count}
        </p>
      </div>
    );
  }
  return (
    <div className="rounded-xl border border-approval/30 bg-approval-soft p-5">
      <div className="flex items-center gap-2 text-approval">
        <Layers className="h-6 w-6" />
        <h2 className="text-xl font-bold">{t("resultMultiTitle")}</h2>
      </div>
      <p className="mt-2 text-sm text-foreground">{t("resultMultiText")}</p>
    </div>
  );
}

function CheckPage() {
  const { t, lang } = useI18n();
  const [form, setForm] = useState({ ...EMPTY });
  const [result, setResult] = useState<Order[] | null>(null);
  const [busy, setBusy] = useState(false);

  const { data: stations = [] } = useQuery({ queryKey: ["ref", "stations"], queryFn: () => fetchReference("stations") });
  const { data: cargos = [] } = useQuery({ queryKey: ["ref", "cargos"], queryFn: () => fetchReference("cargos") });
  const { data: wagons = [] } = useQuery({
    queryKey: ["ref", "wagon_types"],
    queryFn: () => fetchReference("wagon_types"),
  });

  const set = (key: keyof typeof EMPTY) => (v: string) => setForm((f) => ({ ...f, [key]: v }));

  const run = async () => {
    setBusy(true);
    try {
      setResult(await checkRestrictions(form));
    } finally {
      setBusy(false);
    }
  };

  const field = (key: keyof typeof EMPTY, label: string, list?: string[], type = "text") => (
    <div className="space-y-1.5">
      <Label className="text-xs font-medium text-muted-foreground">{label}</Label>
      <Input
        type={type}
        value={form[key]}
        list={list ? `list-${key}` : undefined}
        onChange={(e) => set(key)(e.target.value)}
      />
      {list ? (
        <datalist id={`list-${key}`}>
          {list.slice(0, 400).map((v) => (
            <option key={v} value={v} />
          ))}
        </datalist>
      ) : null}
    </div>
  );

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="text-base">{t("nav_check")}</CardTitle>
          <p className="text-xs text-muted-foreground">{t("hintMultiCondition")}</p>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {field("station_from", t("stationFrom"), stations.map((s) => s.name))}
            {field("station_to", t("stationTo"), stations.map((s) => s.name))}
            {field("cargo", t("cargo"), cargos.map((c) => c.name))}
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
            {field("date", t("date"), undefined, "date")}
          </div>
          <div className="flex gap-2">
            <Button onClick={run} disabled={busy}>
              {t("check")}
            </Button>
            <Button
              variant="outline"
              onClick={() => {
                setForm({ ...EMPTY });
                setResult(null);
              }}
            >
              {t("reset")}
            </Button>
          </div>
        </CardContent>
      </Card>

      {result && (
        <div className="space-y-4">
          <ResultBanner kind={resolveResult(result)} count={result.length} />
          {result.length > 0 && (
            <div className="space-y-3">
              {result.map((o) => (
                <OrderCard key={o.id} order={o} />
              ))}
            </div>
          )}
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
