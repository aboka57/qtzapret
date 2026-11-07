import { useQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { Globe, Search } from "lucide-react";
import { useMemo, useState } from "react";

import { OrderCard } from "@/components/OrderCard";
import { RecentChips } from "@/components/RecentChips";
import { TrainLoaderMini } from "@/components/TrainLoader";
import { StaggerItem, StaggerList } from "@/components/PageTransition";
import { Input } from "@/components/ui/input";
import { useRecentSearches } from "@/hooks/useRecentSearches";
import { fetchOrders, hasStation } from "@/lib/orders";

export const Route = createFileRoute("/_authenticated/general")({
  staticData: { sitemap: false },
  head: () => ({
    meta: [
      { title: "Общие ограничения — QTZapret.kz" },
      {
        name: "description",
        content: "Приказы КТЖ без привязки к станции назначения: запреты на вывоз грузов, общие ограничения и согласования.",
      },
      { property: "og:title", content: "Общие ограничения — QTZapret.kz" },
      { property: "og:description", content: "Действующие общие приказы КТЖ без станции назначения." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: GeneralPage,
});

const norm = (v: string) => v.toUpperCase().replace(/[^A-ZА-ЯЁ0-9]/g, "");

function GeneralPage() {
  const [q, setQ] = useState("");
  const recent = useRecentSearches("general");
  const { data: orders = [], isLoading } = useQuery({
    queryKey: ["orders", "active"],
    queryFn: () => fetchOrders(),
  });

  const list = useMemo(() => {
    const general = orders
      .filter((o) => !hasStation(o))
      .sort((a, b) => b.created_at.localeCompare(a.created_at));
    const n = norm(q);
    if (!n) return general;
    return general.filter((o) =>
      norm([o.number, o.title, o.full_text, ...o.cargo_names, ...o.cargo_codes, ...o.wagon_kinds].join(" ")).includes(n),
    );
  }, [orders, q]);

  return (
    <div className="space-y-4">
      <div className="panel rounded-xl p-5">
        <h1 className="chrome-text flex items-center gap-2 text-lg font-bold">
          <Globe className="h-5 w-5 text-primary" />
          Общие ограничения
        </h1>
        <p className="mt-1 text-xs text-muted-foreground">
          Приказы без станции назначения — например, запрет вывоза груза за пределы РК. Сверху — последние добавленные.
        </p>
        <div className="relative mt-4">
          <Search className="absolute top-2.5 left-3 h-4 w-4 text-muted-foreground" />
          <Input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onBlur={() => recent.add(q)}
            onKeyDown={(e) => e.key === "Enter" && recent.add(q)}
            placeholder="Номер, груз или слово из текста"
            className="pl-9"
          />
        </div>
        <RecentChips items={recent.items} onPick={setQ} onClear={recent.clear} />
      </div>
      {isLoading && <TrainLoaderMini label="загружаем…" />}
      {!isLoading && list.length === 0 && (
        <p className="glass rounded-xl p-6 text-center text-sm text-muted-foreground">Ничего не найдено</p>
      )}
      <StaggerList>
        {list.map((o) => (
          <StaggerItem key={o.id}><OrderCard order={o} /></StaggerItem>
        ))}
      </StaggerList>
    </div>
  );
}
