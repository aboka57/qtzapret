import { useQuery } from "@tanstack/react-query";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { Search } from "lucide-react";
import { useState } from "react";

import { OrderCard } from "@/components/OrderCard";
import { StaggerItem, StaggerList } from "@/components/PageTransition";
import { TrainLoader } from "@/components/TrainLoader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ORDER_KINDS } from "@/lib/domain";
import { useI18n } from "@/lib/i18n";
import { fetchOrders, matchesQuery, type Order } from "@/lib/orders";

const SORTS = [
  { value: "number_asc", label: "Номер ↑" },
  { value: "number_desc", label: "Номер ↓" },
  { value: "date_desc", label: "Дата приказа (новые)" },
  { value: "date_asc", label: "Дата приказа (старые)" },
  { value: "station_asc", label: "Станция (А→Я)" },
  { value: "created_desc", label: "Последние добавленные" },
] as const;

type SortValue = (typeof SORTS)[number]["value"];

type OrdersSearch = { q: string; kind: string; sort: SortValue };

function numOf(n: string) {
  const m = n.match(/\d+/g);
  return m ? Number(m.join("")) : 0;
}

function firstStation(o: Order) {
  return (o.stations_to[0] ?? o.stations_from[0] ?? o.stations_any[0] ?? "яяя").toLowerCase();
}

function sortOrders(list: Order[], sort: SortValue) {
  const arr = [...list];
  switch (sort) {
    case "number_asc":
      return arr.sort((a, b) => numOf(a.number) - numOf(b.number));
    case "number_desc":
      return arr.sort((a, b) => numOf(b.number) - numOf(a.number));
    case "date_asc":
      return arr.sort((a, b) => (a.order_date ?? "").localeCompare(b.order_date ?? ""));
    case "date_desc":
      return arr.sort((a, b) => (b.order_date ?? "").localeCompare(a.order_date ?? ""));
    case "station_asc":
      return arr.sort((a, b) => firstStation(a).localeCompare(firstStation(b), "ru"));
    case "created_desc":
    default:
      return arr.sort((a, b) => b.created_at.localeCompare(a.created_at));
  }
}

export const Route = createFileRoute("/_authenticated/orders/")({
  staticData: { sitemap: false },
  validateSearch: (search: Record<string, unknown>): OrdersSearch => ({
    q: typeof search["q"] === "string" ? search["q"] : "",
    kind: typeof search["kind"] === "string" ? search["kind"] : "",
    sort: SORTS.some((s) => s.value === search["sort"])
      ? (search["sort"] as SortValue)
      : "created_desc",
  }),
  head: () => ({
    meta: [
      { title: "Реестр приказов — QTZapret.kz" },
      { name: "description", content: "Полный реестр действующих приказов и ограничений КТЖ с поиском и сортировкой." },
      { property: "og:title", content: "Реестр приказов — QTZapret.kz" },
      { property: "og:description", content: "Действующие приказы КТЖ с фильтрами и сортировкой." },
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

  const filtered = sortOrders(
    orders.filter((o) => matchesQuery(o, search.q)).filter((o) => !search.kind || o.kinds.includes(search.kind)),
    search.sort,
  );

  return (
    <div className="space-y-4">
      <div className="panel rounded-xl p-4">
        <form
          className="flex flex-col gap-2 sm:flex-row sm:flex-wrap"
          onSubmit={(e) => {
            e.preventDefault();
            void navigate({ search: (prev) => ({ ...prev, q }) });
          }}
        >
          <div className="relative min-w-50 flex-1">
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
          <select
            value={search.sort}
            onChange={(e) =>
              void navigate({ search: (prev) => ({ ...prev, sort: e.target.value as SortValue }) })
            }
            className="h-9 rounded-md border border-input bg-transparent px-3 text-sm"
          >
            {SORTS.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </select>
          <Button type="submit" className="press">
            {t("search")}
          </Button>
          <Button
            type="button"
            variant="outline"
            className="press"
            onClick={() => {
              setQ("");
              void navigate({ search: () => ({ q: "", kind: "", sort: "created_desc" as SortValue }) });
            }}
          >
            {t("reset")}
          </Button>
        </form>
        <p className="mt-2 font-mono text-xs text-muted-foreground">
          {t("ordersFound")}: {isLoading ? "…" : filtered.length}
        </p>
      </div>

      {isLoading && <TrainLoader label="загружаем реестр…" className="py-10" />}

      {!isLoading && filtered.length === 0 && (
        <p className="panel rounded-xl p-6 text-center text-sm text-muted-foreground">{t("nothingFound")}</p>
      )}

      <StaggerList>
        {filtered.map((o) => (
          <StaggerItem key={o.id}>
            <OrderCard order={o} />
          </StaggerItem>
        ))}
      </StaggerList>
    </div>
  );
}
