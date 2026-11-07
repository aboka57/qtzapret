import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";

import { TrainLoader } from "@/components/TrainLoader";
import { StaggerItem, StaggerList } from "@/components/PageTransition";
import { useAuth } from "@/hooks/useAuth";
import { useI18n } from "@/lib/i18n";
import { fetchActorLog, fetchAppUsers } from "@/lib/orders";

export const Route = createFileRoute("/_authenticated/admin/users/$id")({
  staticData: { sitemap: false },
  head: () => ({
    meta: [
      { title: "Действия администратора — QTZapret.kz" },
      { name: "description", content: "История действий администратора в базе приказов КТЖ." },
      { property: "og:title", content: "Действия администратора — QTZapret.kz" },
      { property: "og:description", content: "Журнал создания, изменения и удаления приказов." },
    ],
  }),
  component: UserAuditPage,
});

const ACTION_LABEL: Record<string, string> = {
  create: "создан приказ",
  update: "изменён приказ",
  delete: "удалён приказ",
  auto_archived: "автоархивация",
  role_granted: "выдана роль",
  role_revoked: "снята роль",
};

function UserAuditPage() {
  const { id } = Route.useParams();
  const { t } = useI18n();
  const { isStaff } = useAuth();

  const { data: users = [] } = useQuery({ queryKey: ["app-users"], queryFn: fetchAppUsers, enabled: isStaff });
  const user = users.find((u) => u.id === id);

  const { data: log = [], isLoading } = useQuery({
    queryKey: ["actor-log", user?.email],
    queryFn: () => fetchActorLog(user!.email),
    enabled: isStaff && !!user?.email,
  });

  if (!isStaff) return <p className="text-sm text-muted-foreground">{t("noAccess")}</p>;

  return (
    <div className="space-y-4">
      <Link to="/admin/users" className="text-xs font-semibold text-primary hover:underline">
        ← Пользователи
      </Link>

      <div className="panel rounded-xl p-4">
        <h1 className="chrome-text text-lg font-bold">{user?.email ?? "Учётная запись"}</h1>
        <p className="mt-1 font-mono text-xs text-muted-foreground">
          Роль: {user?.role === "super_admin" ? "SUPER ADMIN" : user?.role === "admin" ? "ADMIN" : "USER"}
        </p>
      </div>

      {isLoading && <TrainLoader label="загружаем историю…" className="py-10" />}

      {!isLoading && log.length === 0 && (
        <p className="panel rounded-xl p-6 text-center text-sm text-muted-foreground">Действий пока нет.</p>
      )}

      <StaggerList>
        {log.map((row) => (
          <StaggerItem key={row.id}>
          <div className="glass rail-card rounded-lg px-4 py-3 text-sm">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-xs text-baby-blue">
                {new Date(row.created_at).toLocaleString("ru-RU")}
              </span>
              <span className="font-semibold text-foreground">
                {ACTION_LABEL[row.action] ?? row.action}
              </span>
              {row.order_number ? (
                <span className="font-mono text-xs text-primary">№ {row.order_number}</span>
              ) : null}
            </div>
          </div>
          </StaggerItem>
        ))}
      </StaggerList>
    </div>
  );
}
