import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Download, FileText, Pencil } from "lucide-react";

import { OrderCard } from "@/components/OrderCard";
import { TrainLoader } from "@/components/TrainLoader";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { formatDateTime } from "@/lib/domain";
import { useI18n } from "@/lib/i18n";
import { fetchAttachments, fetchOrder, fetchOrderHistory } from "@/lib/orders";

export const Route = createFileRoute("/_authenticated/orders/$id")({
  staticData: { sitemap: false },
  head: () => ({
    meta: [
      { title: "Приказ — QTZapret.kz" },
      { name: "description", content: "Карточка приказа КТЖ: условия, исключения, срок действия и документы." },
      { property: "og:title", content: "Приказ — QTZapret.kz" },
      { property: "og:description", content: "Полные условия приказа и прикреплённые документы." },
    ],
  }),
  errorComponent: ({ error }) => (
    <p role="alert" className="rounded-xl border border-border bg-card p-6 text-sm">
      {error instanceof Error ? error.message : String(error)}
    </p>
  ),
  notFoundComponent: () => <p className="p-6 text-sm text-muted-foreground">Приказ не найден</p>,
  component: OrderDetail,
});

function OrderDetail() {
  const { id } = Route.useParams();
  const { t, lang } = useI18n();
  const { isStaff } = useAuth();

  const { data: order, isLoading } = useQuery({ queryKey: ["order", id], queryFn: () => fetchOrder(id) });
  const { data: files = [] } = useQuery({ queryKey: ["attachments", id], queryFn: () => fetchAttachments(id) });
  const { data: history = [] } = useQuery({ queryKey: ["history", id], queryFn: () => fetchOrderHistory(id) });

  const openFile = async (path: string) => {
    const { data } = await supabase.storage.from("order-documents").createSignedUrl(path, 300);
    if (data?.signedUrl) window.open(data.signedUrl, "_blank", "noopener");
  };

  if (isLoading) return <TrainLoader label="подаём приказ на платформу…" className="py-10" />;
  if (!order) return <p className="text-sm text-muted-foreground">{t("nothingFound")}</p>;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Link to="/orders" search={{ q: "", kind: "", sort: "created_desc" as const }} className="text-xs font-semibold text-primary hover:underline">
          ← {t("nav_orders")}
        </Link>
        {isStaff && (
          <Button asChild size="sm" variant="outline">
            <Link to="/admin/orders/$id/edit" params={{ id: order.id }}>
              <Pencil className="mr-2 h-3.5 w-3.5" />
              {t("edit")}
            </Link>
          </Button>
        )}
      </div>

      <OrderCard order={order} />

      <Card>
        <CardHeader>
          <CardTitle className="text-base">{t("attachments")}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          {files.length === 0 && <p className="text-sm text-muted-foreground">—</p>}
          {files.map((f) => (
            <button
              key={f.id}
              onClick={() => void openFile(f.file_path)}
              className="flex w-full items-center gap-2 rounded-md border border-border p-2 text-left text-sm hover:bg-secondary"
            >
              <FileText className="h-4 w-4 text-primary" />
              <span className="flex-1 truncate">{f.file_name}</span>
              <Download className="h-4 w-4 text-muted-foreground" />
            </button>
          ))}
        </CardContent>
      </Card>

      {isStaff && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">{t("history")}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {history.length === 0 && <p className="text-sm text-muted-foreground">—</p>}
            {history.map((h) => (
              <div key={h.id} className="rounded-md border border-border p-2 text-xs">
                <span className="font-semibold text-foreground">{h.action}</span>
                <span className="text-muted-foreground"> · {h.actor_email ?? "—"} · {formatDateTime(h.created_at)}</span>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      <p className="text-xs text-muted-foreground">
        {t("addedAt")}: {formatDateTime(order.created_at)} · {lang === "ru" ? "Обновлён" : "Жаңартылды"}:{" "}
        {formatDateTime(order.updated_at)}
      </p>
    </div>
  );
}
