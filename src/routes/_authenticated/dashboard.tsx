import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { Ban, CheckCircle2, ClipboardList, Search, ShieldQuestion } from "lucide-react";
import { useState } from "react";

import { KindBadge } from "@/components/StatusBadge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { useI18n } from "@/lib/i18n";
import { formatDate, kindGroup, validityText } from "@/lib/domain";
import { fetchOrders } from "@/lib/orders";

export const Route = createFileRoute("/_authenticated/dashboard")({
  head: () => ({
    meta: [
      { title: "Главная — ktzapret.kz" },
      { name: "description", content: "Сводка действующих запретов, разрешений и согласований по приказам КТЖ." },
      { property: "og:title", content: "Главная — ktzapret.kz" },
      { property: "og:description", content: "Сводка действующих ограничений КТЖ." },
    ],
  }),
  component: Dashboard,
});

function Dashboard() {
  const { t, lang } = useI18n();
  const navigate = useNavigate();
  const [q, setQ] = useState("");

  const { data: orders = [], isLoading } = useQuery({ queryKey: ["orders", "active"], queryFn: () => fetchOrders() });

  const bans = orders.filter((o) => o.kinds.some((k) => kindGroup(k) === "ban" || kindGroup(k) === "restriction"));
  const permits = orders.filter((o) => o.kinds.some((k) => kindGroup(k) === "permit"));
  const approvals = orders.filter((o) => o.kinds.some((k) => kindGroup(k) === "approval"));

  const cards = [
    { label: t("activeBans"), count: bans.length, icon: Ban, cls: "text-ban bg-ban-soft" },
    { label: t("activePermits"), count: permits.length, icon: CheckCircle2, cls: "text-permit bg-permit-soft" },
    { label: t("activeApprovals"), count: approvals.length, icon: ShieldQuestion, cls: "text-approval bg-approval-soft" },
    { label: t("nav_orders"), count: orders.length, icon: ClipboardList, cls: "text-primary bg-accent" },
  ];

  return (
    <div className="space-y-6">
      <section className="rounded-xl border border-border bg-card p-6 shadow-sm">
        <h1 className="text-2xl font-bold tracking-tight text-foreground">{t("tagline")}</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Быстрая проверка: есть ли запрет, разрешение или требуется согласование по конкретному вагону, грузу
          или направлению.
        </p>
        <form
          className="mt-4 flex flex-col gap-2 sm:flex-row"
          onSubmit={(e) => {
            e.preventDefault();
            void navigate({ to: "/orders", search: { q, kind: "", sort: "created_desc" as const } });
          }}
        >
          <div className="relative flex-1">
            <Search className="absolute top-2.5 left-3 h-4 w-4 text-muted-foreground" />
            <Input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder={t("smartSearch")}
              className="pl-9"
            />
          </div>
          <Button type="submit">{t("search")}</Button>
          <Button type="button" variant="outline" onClick={() => void navigate({ to: "/check" })}>
            {t("nav_check")}
          </Button>
        </form>
      </section>

      <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map((c) => (
          <Card key={c.label}>
            <CardContent className="flex items-center gap-3 p-4">
              <span className={`flex h-10 w-10 items-center justify-center rounded-lg ${c.cls}`}>
                <c.icon className="h-5 w-5" />
              </span>
              <div>
                <div className="text-2xl font-bold text-foreground">{isLoading ? "—" : c.count}</div>
                <div className="text-xs text-muted-foreground">{c.label}</div>
              </div>
            </CardContent>
          </Card>
        ))}
      </section>

      <section>
        <Card>
          <CardHeader>
            <CardTitle className="text-base">{t("latestOrders")}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {isLoading && <p className="text-sm text-muted-foreground">{t("loading")}</p>}
            {orders.slice(0, 8).map((o) => (
              <Link
                key={o.id}
                to="/orders/$id"
                params={{ id: o.id }}
                className="block rounded-lg border border-border p-3 transition-colors hover:bg-secondary"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-xs font-semibold text-primary">№ {o.number}</span>
                  <span className="text-xs text-muted-foreground">{formatDate(o.order_date)}</span>
                  {o.kinds.map((k) => (
                    <KindBadge key={k} kind={k} lang={lang} custom={o.custom_kind} />
                  ))}
                </div>
                <div className="mt-1 text-sm font-medium text-foreground">{o.title}</div>
                <div className="text-xs text-muted-foreground">{validityText(o, lang)}</div>
              </Link>
            ))}
          </CardContent>
        </Card>
      </section>
    </div>
  );
}
