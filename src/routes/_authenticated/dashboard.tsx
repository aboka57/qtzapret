import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { Ban, CheckCircle2, ClipboardList, Search, ShieldQuestion } from "lucide-react";
import { useState } from "react";

import { KindBadge } from "@/components/StatusBadge";
import { StaggerItem, StaggerList } from "@/components/PageTransition";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { useI18n } from "@/lib/i18n";
import { formatDate, kindGroup, validityText } from "@/lib/domain";
import { fetchOrders } from "@/lib/orders";

export const Route = createFileRoute("/_authenticated/dashboard")({
  staticData: { sitemap: false },
  head: () => ({
    meta: [
      { title: "Обзор — QTZapret.kz" },
      { name: "description", content: "Сводка действующих запретов, разрешений и согласований по приказам КТЖ." },
      { property: "og:title", content: "Обзор — QTZapret.kz" },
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

      <StaggerList>
      <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map((c) => (
          <StaggerItem key={c.label}>
          <Card className="rail-card h-full transition-transform hover:-translate-y-1">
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
          </StaggerItem>
        ))}
      </section>
      </StaggerList>

    </div>
  );
}
