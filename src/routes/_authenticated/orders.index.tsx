import { useQuery } from "@tanstack/react-query";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { Search } from "lucide-react";
import { useState } from "react";

import { OrderCard } from "@/components/OrderCard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ORDER_KINDS } from "@/lib/domain";
import { useI18n } from "@/lib/i18n";
import { fetchOrders, matchesQuery } from "@/lib/orders";

type OrdersSearch = { q: string; kind: string };

export const Route = createFileRoute("/_authenticated/orders/")({
  validateSearch: (search: Record<string, unknown>): OrdersSearch => ({
    q: typeof search["q"] === "string" ? search["q"] : "",
    kind: typeof search["kind"] === "string" ? search["kind"] : "",
  }),
  head: () => ({
    meta: [
      { title: "Реестр приказов — Ktztrue.kz" },
      { name: "description", content: "Полный реестр действующих приказов и ограничений КТЖ с поиском по параметрам." },
      { property: "og:title", content: "Реестр приказов — Ktztrue.kz" },
      { property: "og:description", content: "Действующие приказы КТЖ с фильтрами и поиском." },
    ],
  }),
  component: OrdersPage,
});

function OrdersPage() {
  const { t, lang } = useI18n();
  const search = Route.useSearch();
  const navigate = useNavigate({ from: Route.fullPath });
  const [q, setQ] = useState(search.q);

  const { data: orders = [], isLoading } = useQuery({ queryKey: ["orders", "active"], queryFn: () => fetchOrders() });

  const filtered = orders
    .filter((o) => matchesQuery(o, search.q))
    .filter((o) => !search.kind || o.kinds.includes(search.kind));

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-border bg-card p-4">
        <form
          className="flex flex-col gap-2 sm:flex-row"
          onSubmit={(e) => {
            e.preventDefault();
            void navigate({ search: (prev) => ({ ...prev, q }) });
          }}
        >
          <div className="relative flex-1">
            <Search className="absolute top-2.5 left-3 h-4 w-4 text-muted-foreground" />
            <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("smartSearch")} className="pl-9" />
          </div>
          <select
            value={search.kind}
            onChange={(e) => void navigate({ search: (prev) => ({ ...prev, kind: e.target.value }) })}
            className="h-9 rounded-md border border-input bg-transparent px-3 text-sm"
          >
            <option value="">{t("kinds")}: —</option>
            {ORDER_KINDS.map((k) => (
              <option key={k.value} value={k.value}>
                {k.label[lang]}
              </option>
            ))}
          </select>
          <Button type="submit">{t("search")}</Button>
          <Button
            type="button"
            variant="outline"
            onClick={() => {
              setQ("");
              void navigate({ search: () => ({ q: "", kind: "" }) });
            }}
          >
            {t("reset")}
          </Button>
        </form>
        <p className="mt-2 text-xs text-muted-foreground">
          {t("ordersFound")}: {isLoading ? "…" : filtered.length}
        </p>
      </div>

      {!isLoading && filtered.length === 0 && (
        <p className="rounded-xl border border-border bg-card p-6 text-center text-sm text-muted-foreground">
          {t("nothingFound")}
        </p>
      )}

      <div className="space-y-3">
        {filtered.map((o) => (
          <OrderCard key={o.id} order={o} />
        ))}
      </div>
    </div>
  );
}
