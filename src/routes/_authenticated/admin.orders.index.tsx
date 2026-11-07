import { useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { FileUp, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { DeleteOrderDialog } from "@/components/DeleteOrderDialog";
import { KindBadge, StatusBadge } from "@/components/StatusBadge";
import { StaggerItem, StaggerList } from "@/components/PageTransition";
import { TrainLoader } from "@/components/TrainLoader";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { formatDate } from "@/lib/domain";
import { useI18n } from "@/lib/i18n";
import { fetchAllOrders, logAction } from "@/lib/orders";

export const Route = createFileRoute("/_authenticated/admin/orders/")({
  staticData: { sitemap: false },
  head: () => ({
    meta: [
      { title: "Управление приказами — QTZapret.kz" },
      { name: "description", content: "Панель администратора: добавление, редактирование и архивация приказов КТЖ." },
      { property: "og:title", content: "Управление приказами — QTZapret.kz" },
      { property: "og:description", content: "Администрирование базы приказов QTZapret.kz." },
    ],
  }),
  component: AdminOrders,
});

function AdminOrders() {
  const { t, lang } = useI18n();
  const { isStaff } = useAuth();
  const qc = useQueryClient();
  const { data: orders = [], isLoading } = useQuery({ queryKey: ["orders", "all"], queryFn: fetchAllOrders });
  const [pendingDelete, setPendingDelete] = useState<{ id: string; number: string } | null>(null);

  if (!isStaff) return <p className="text-sm text-muted-foreground">{t("noAccess")}</p>;

  const remove = async (id: string, number: string) => {
    const { error } = await supabase.from("orders").delete().eq("id", id);
    if (error) {
      toast.error(error.message);
      return;
    }
    await logAction({ order: { id, number }, action: "deleted" });
    toast.success(t("deleted"));
    setPendingDelete(null);
    void qc.invalidateQueries({ queryKey: ["orders"] });
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-lg font-semibold text-foreground">{t("nav_admin")}</h1>
        <div className="flex gap-2">
          <Button asChild size="sm" variant="outline">
            <Link to="/admin/orders/import">
              <FileUp className="mr-2 h-4 w-4" />
              Импорт CSV
            </Link>
          </Button>
          <Button asChild size="sm">
            <Link to="/admin/orders/new">
              <Plus className="mr-2 h-4 w-4" />
              {t("newOrder")}
            </Link>
          </Button>
        </div>
      </div>

      {isLoading && <TrainLoader label="формируем административный состав…" className="py-10" />}

      <StaggerList>
        {orders.map((o) => (
          <StaggerItem key={o.id}>
          <div className="rail-card flex flex-wrap items-center gap-2 rounded-lg border border-border bg-card p-3 transition-transform hover:translate-x-0.5">
            <span className="font-mono text-sm font-bold text-primary">№ {o.number}</span>
            <span className="text-xs text-muted-foreground">{formatDate(o.order_date)}</span>
            <StatusBadge status={o.status} lang={lang} />
            {o.kinds.slice(0, 2).map((k) => (
              <KindBadge key={k} kind={k} lang={lang} custom={o.custom_kind} />
            ))}
            <span className="min-w-40 flex-1 truncate text-sm text-foreground">{o.title}</span>
            <Button asChild size="sm" variant="outline">
              <Link to="/admin/orders/$id/edit" params={{ id: o.id }}>
                {t("edit")}
              </Link>
            </Button>
            {isStaff && (
              <Button size="sm" variant="destructive" onClick={() => setPendingDelete({ id: o.id, number: o.number })}>
                <Trash2 className="h-3.5 w-3.5" />
              </Button>
            )}
          </div>
          </StaggerItem>
        ))}
      </StaggerList>

      {pendingDelete && (
        <DeleteOrderDialog
          number={pendingDelete.number}
          onConfirm={() => void remove(pendingDelete.id, pendingDelete.number)}
          onCancel={() => setPendingDelete(null)}
        />
      )}
    </div>
  );
}
