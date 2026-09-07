import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { ShieldCheck } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { lovable } from "@/integrations/lovable/index";
import { supabase } from "@/integrations/supabase/client";
import { useI18n } from "@/lib/i18n";

const SAFE_PATHS = ["/check", "/dashboard", "/orders", "/archive", "/admin/orders", "/admin/users"];

export const Route = createFileRoute("/auth")({
  validateSearch: (search: Record<string, unknown>): { redirect?: string } => {
    const value = search["redirect"];
    return typeof value === "string" && SAFE_PATHS.includes(value) ? { redirect: value } : {};
  },
  head: () => ({
    meta: [
      { title: "Вход — ktzapret.kz" },
      {
        name: "description",
        content: "Вход в базу приказов и ограничений КТЖ ktzapret.kz через корпоративный аккаунт Google.",
      },
      { property: "og:title", content: "Вход — ktzapret.kz" },
      { property: "og:description", content: "Доступ к внутренней базе приказов КТЖ." },
    ],
  }),
  component: AuthPage,
  ssr: false,
});

function AuthPage() {
  const { t } = useI18n();
  const navigate = useNavigate();
  const { redirect } = Route.useSearch();
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      if (data.session) {
        if (redirect === "/orders") void navigate({ to: "/orders", search: { q: "", kind: "", sort: "created_desc" } });
        else void navigate({ to: (redirect ?? "/dashboard") as "/dashboard" });
      }
    });
  }, [navigate, redirect]);

  const signIn = async () => {
    setBusy(true);
    const result = await lovable.auth.signInWithOAuth("google", {
      redirect_uri: redirect
        ? `${window.location.origin}/auth?redirect=${encodeURIComponent(redirect)}`
        : window.location.origin,
    });
    if (result.error) {
      setBusy(false);
      toast.error("Не удалось войти. Попробуйте ещё раз.");
      return;
    }
    if (result.redirected) return;
    void navigate({ to: (redirect ?? "/dashboard") as "/dashboard" });
  };

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-background px-4">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_60%_40%_at_50%_-10%,rgba(80,138,168,0.28),transparent_70%)]" />
      <Card className="panel relative w-full max-w-md overflow-hidden border-border/60">
        <div className="sheen pointer-events-none absolute inset-0 opacity-30" />
        <CardHeader className="relative items-center text-center">
          <span className="chrome mx-auto flex h-14 w-14 items-center justify-center rounded-2xl">
            <img src="/ktz-logo.png" alt="ktzapret.kz" className="h-10 w-10 object-contain" />
          </span>
          <CardTitle className="chrome-text mt-4 text-3xl tracking-wide">ktzapret.kz</CardTitle>
          <CardDescription className="text-muted-foreground">{t("tagline")}</CardDescription>
        </CardHeader>
        <CardContent className="relative space-y-4">
          <Button
            className="w-full bg-primary font-semibold tracking-wide shadow-[0_0_24px_-6px_rgba(80,138,168,0.55)] transition-all hover:bg-primary/90 hover:shadow-[0_0_32px_-4px_rgba(80,138,168,0.75)]"
            size="lg"
            onClick={signIn}
            disabled={busy}
          >
            {t("signIn")}
          </Button>
          <p className="flex items-start gap-2 text-xs text-muted-foreground">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-baby-blue" />
            Доступ к данным предоставляется только сотрудникам. Все действия администраторов фиксируются в
            истории изменений.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
