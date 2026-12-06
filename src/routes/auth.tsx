import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { ShieldCheck } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { lovable } from "@/integrations/lovable/index";
import { supabase } from "@/integrations/supabase/client";
import { Logo } from "@/components/Logo";
import { TrainLoaderMini } from "@/components/TrainLoader";
import { useI18n } from "@/lib/i18n";

const SAFE_PATHS = ["/check", "/general", "/dashboard", "/orders", "/archive", "/admin/orders", "/admin/users"];

export const Route = createFileRoute("/auth")({
  staticData: { sitemap: false },
  validateSearch: (search: Record<string, unknown>): { redirect?: string } => {
    const value = search["redirect"];
    return typeof value === "string" && SAFE_PATHS.includes(value) ? { redirect: value } : {};
  },
  head: () => ({
    meta: [
      { title: "Вход — QTZapret.kz" },
      {
        name: "description",
        content: "Вход в базу приказов и ограничений КТЖ QTZapret.kz через корпоративный аккаунт Google.",
      },
      { property: "og:title", content: "Вход — QTZapret.kz" },
      { property: "og:description", content: "Доступ к внутренней базе приказов КТЖ." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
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

  const goAfterLogin = () => {
    if (redirect === "/orders") void navigate({ to: "/orders", search: { q: "", kind: "", sort: "created_desc" } });
    else void navigate({ to: (redirect ?? "/") as "/" });
  };

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      if (data.session) goAfterLogin();
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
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
    goAfterLogin();
  };

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-background px-4">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_60%_40%_at_50%_-10%,rgba(80,138,168,0.28),transparent_70%)]" />
      <Card className="panel relative w-full max-w-md overflow-hidden border-border/60">
        <div className="sheen pointer-events-none absolute inset-0 opacity-30" />
        <CardHeader className="relative items-center text-center">
          <Logo className="mx-auto h-16 sm:h-20" />
          <CardTitle className="sr-only">QTZapret.kz</CardTitle>
          <CardDescription className="text-muted-foreground">{t("tagline")}</CardDescription>
        </CardHeader>
        <CardContent className="relative space-y-4">
          <Button
            className="w-full bg-primary font-semibold tracking-wide shadow-[0_0_24px_-6px_rgba(80,138,168,0.55)] transition-all hover:bg-primary/90 hover:shadow-[0_0_32px_-4px_rgba(80,138,168,0.75)]"
            size="lg"
            onClick={signIn}
            disabled={busy}
          >
            {busy ? <TrainLoaderMini label="отправляем на станцию входа…" /> : t("signIn")}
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
