import { createFileRoute } from "@tanstack/react-router";

import { OrderForm } from "@/components/OrderForm";
import { useAuth } from "@/hooks/useAuth";
import { useI18n } from "@/lib/i18n";

export const Route = createFileRoute("/_authenticated/admin/orders/new")({
  head: () => ({
    meta: [
      { title: "Новый приказ — ktzapret.kz" },
      { name: "description", content: "Добавление нового приказа или ограничения в базу ktzapret.kz." },
      { property: "og:title", content: "Новый приказ — ktzapret.kz" },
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
