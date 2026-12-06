import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ShieldCheck, ShieldOff, UserRound } from "lucide-react";
import { toast } from "sonner";

import { TrainLoader } from "@/components/TrainLoader";
import { StaggerItem, StaggerList } from "@/components/PageTransition";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { selectablePositions } from "@/lib/employee-schema";
import { setEmployeeJobTitle } from "@/lib/employees";
import { useAuth } from "@/hooks/useAuth";
import { formatDate } from "@/lib/domain";
import { useI18n } from "@/lib/i18n";
import { fetchAppUsers, setUserRole } from "@/lib/orders";

export const Route = createFileRoute("/_authenticated/admin/users/")({
  staticData: { sitemap: false },
  head: () => ({
    meta: [
      { title: "Пользователи — QTZapret.kz" },
      { name: "description", content: "Управление администраторами базы приказов КТЖ." },
      { property: "og:title", content: "Пользователи — QTZapret.kz" },
      { property: "og:description", content: "Назначение и снятие прав администратора." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: UsersPage,
});

function UsersPage() {
  const { t } = useI18n();
  const { isStaff, isSuper } = useAuth();
  const qc = useQueryClient();

  const { data: users = [], isLoading } = useQuery({
    queryKey: ["app-users"],
    queryFn: fetchAppUsers,
    enabled: isStaff,
  });

  const mutate = useMutation({
    mutationFn: ({ id, role }: { id: string; role: "admin" | "user" }) => setUserRole(id, role),
    onSuccess: () => {
      toast.success("Права обновлены");
      void qc.invalidateQueries({ queryKey: ["app-users"] });
    },
    onError: () => toast.error("Не удалось изменить права"),
  });

  const positionMutation = useMutation({
    mutationFn: ({ id, title }: { id: string; title: string }) => setEmployeeJobTitle(id, title),
    onSuccess: () => {
      toast.success("Должность обновлена");
      void qc.invalidateQueries({ queryKey: ["app-users"] });
      void qc.invalidateQueries({ queryKey: ["employee-profile"] });
    },
    onError: () => toast.error("Не удалось изменить должность"),
  });

  if (!isStaff) return <p className="text-sm text-muted-foreground">{t("noAccess")}</p>;

  return (
    <div className="space-y-4">
      <div className="panel rounded-xl p-4">
        <h1 className="chrome-text text-lg font-bold">Пользователи и администраторы</h1>
        <p className="mt-1 text-xs text-muted-foreground">
          {isSuper
            ? "Вы супер-администратор: можете назначать и снимать администраторов."
            : "Только супер-администратор может назначать и снимать администраторов."}
        </p>
      </div>

      {isLoading && <TrainLoader label="загружаем пользователей…" className="py-10" />}

      <StaggerList>
        {users.map((u) => (
          <StaggerItem key={u.id}>
          <div className="panel rail-card flex flex-wrap items-center gap-3 rounded-xl p-4">
            <span className="chrome flex h-9 w-9 items-center justify-center rounded-full text-primary">
              <UserRound className="h-4 w-4" />
            </span>
            <div className="min-w-45 flex-1">
              <Link
                to="/admin/users/$id"
                params={{ id: u.id }}
                className="font-mono text-sm font-semibold text-primary hover:underline"
              >
                {u.email}
              </Link>
              <p className="font-mono text-[11px] text-muted-foreground">
                {u.full_name ? `${u.full_name} · ` : ""}
                регистрация {formatDate(u.created_at.slice(0, 10))}
              </p>
              <p className="mt-1 text-xs text-muted-foreground">{u.job_title ?? "Должность не указана"}</p>
            </div>
            {isSuper && (
              <div className="w-full sm:w-64">
                <Select value={u.job_title ?? ""} disabled={positionMutation.isPending}
                  onValueChange={(title) => positionMutation.mutate({ id: u.id, title })}>
                  <SelectTrigger aria-label={`Должность сотрудника ${u.email}`}><SelectValue placeholder="Назначить должность" /></SelectTrigger>
                  <SelectContent>{selectablePositions(true).map((position) => <SelectItem key={position} value={position}>{position}</SelectItem>)}</SelectContent>
                </Select>
              </div>
            )}
            <span
              className={`rounded-md px-2 py-1 font-mono text-[11px] tracking-wide ${
                u.role === "super_admin"
                  ? "bg-primary/20 text-primary"
                  : u.role === "admin"
                    ? "bg-permit-soft text-permit"
                    : "bg-secondary/60 text-muted-foreground"
              }`}
            >
              {u.role === "super_admin" ? "SUPER ADMIN" : u.role === "admin" ? "ADMIN" : "USER"}
            </span>

            {isSuper && u.role !== "super_admin" && (
              <div className="flex gap-2">
                {u.role === "admin" ? (
                  <Button
                    size="sm"
                    variant="outline"
                    className="press border-ban/50 text-ban"
                    disabled={mutate.isPending}
                    onClick={() => mutate.mutate({ id: u.id, role: "user" })}
                  >
                    <ShieldOff className="mr-1.5 h-3.5 w-3.5" />
                    Снять админа
                  </Button>
                ) : (
                  <Button
                    size="sm"
                    className="press"
                    disabled={mutate.isPending}
                    onClick={() => mutate.mutate({ id: u.id, role: "admin" })}
                  >
                    <ShieldCheck className="mr-1.5 h-3.5 w-3.5" />
                    Сделать админом
                  </Button>
                )}
              </div>
            )}
          </div>
          </StaggerItem>
        ))}
      </StaggerList>
    </div>
  );
}
