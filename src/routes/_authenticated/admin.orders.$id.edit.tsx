import { useQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";

import { OrderForm } from "@/components/OrderForm";
import { TrainLoader } from "@/components/TrainLoader";
import { useAuth } from "@/hooks/useAuth";
import { useI18n } from "@/lib/i18n";
import { fetchOrder } from "@/lib/orders";

export const Route = createFileRoute("/_authenticated/admin/orders/$id/edit")({
  staticData: { sitemap: false },
  head: () => ({
    meta: [
      { title: "Редактирование приказа — QTZapret.kz" },
      { name: "description", content: "Изменение условий, срока действия и документов приказа КТЖ." },
      { property: "og:title", content: "Редактирование приказа — QTZapret.kz" },
      { property: "og:description", content: "Форма редактирования приказа QTZapret.kz." },
    ],
  }),
  component: EditOrderPage,
});

function EditOrderPage() {
  const { id } = Route.useParams();
  const { isStaff } = useAuth();
  const { t } = useI18n();
  const { data: order, isLoading } = useQuery({ queryKey: ["order", id], queryFn: () => fetchOrder(id) });

  if (!isStaff) return <p className="text-sm text-muted-foreground">{t("noAccess")}</p>;
  if (isLoading) return <TrainLoader label="подаём приказ на редактирование…" className="py-10" />;
  if (!order) return <p className="text-sm text-muted-foreground">{t("nothingFound")}</p>;
  return <OrderForm order={order} />;
}
