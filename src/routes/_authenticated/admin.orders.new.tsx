import { createFileRoute } from "@tanstack/react-router";

import { OrderForm } from "@/components/OrderForm";
import { useAuth } from "@/hooks/useAuth";
import { useI18n } from "@/lib/i18n";

export const Route = createFileRoute("/_authenticated/admin/orders/new")({
  staticData: { sitemap: false },
  head: () => ({
    meta: [
      { title: "Новый приказ — QTZapret.kz" },
      { name: "description", content: "Добавление нового приказа или ограничения в базу QTZapret.kz." },
      { property: "og:title", content: "Новый приказ — QTZapret.kz" },
      { property: "og:description", content: "Форма добавления приказа КТЖ." },
    ],
  }),
  component: NewOrderPage,
});

function NewOrderPage() {
  const { isStaff } = useAuth();
  const { t } = useI18n();
  if (!isStaff) return <p className="text-sm text-muted-foreground">{t("noAccess")}</p>;
  return <OrderForm />;
}
