import { useQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";

import { OrderCard } from "@/components/OrderCard";
import { useI18n } from "@/lib/i18n";
import { fetchOrders } from "@/lib/orders";

export const Route = createFileRoute("/_authenticated/archive")({
  head: () => ({
    meta: [
      { title: "Архив приказов — ktzapret.kz" },
      { name: "description", content: "Истёкшие, отменённые и архивные приказы КТЖ для справки и истории." },
      { property: "og:title", content: "Архив приказов — ktzapret.kz" },
      { property: "og:description", content: "Архив недействующих приказов КТЖ." },
    ],
  }),
  component: ArchivePage,
});

function ArchivePage() {
  const { t } = useI18n();
  const { data: orders = [], isLoading } = useQuery({
    queryKey: ["orders", "archive"],
    queryFn: () => fetchOrders({ archived: true }),
  });

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-border bg-card p-4">
        <h1 className="text-lg font-semibold text-foreground">{t("nav_archive")}</h1>
        <p className="mt-1 text-xs text-muted-foreground">{t("archiveNote")}</p>
      </div>
      {isLoading && <p className="text-sm text-muted-foreground">{t("loading")}</p>}
      {!isLoading && orders.length === 0 && (
        <p className="rounded-xl border border-border bg-card p-6 text-center text-sm text-muted-foreground">
          {t("nothingFound")}
        </p>
      )}
      <div className="space-y-3">
        {orders.map((o) => (
          <OrderCard key={o.id} order={o} />
        ))}
      </div>
    </div>
  );
}
