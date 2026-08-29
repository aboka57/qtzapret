import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { ShieldCheck, TrainFront } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { lovable } from "@/integrations/lovable/index";
import { supabase } from "@/integrations/supabase/client";
import { useI18n } from "@/lib/i18n";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "Вход — Ktztrue.kz" },
      {
        name: "description",
        content: "Вход в базу приказов и ограничений КТЖ Ktztrue.kz через корпоративный аккаунт Google.",
      },
      { property: "og:title", content: "Вход — Ktztrue.kz" },
      { property: "og:description", content: "Доступ к внутренней базе приказов КТЖ." },
    ],
  }),
  component: AuthPage,
});

function AuthPage() {
  const { t } = useI18n();
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      if (data.session) void navigate({ to: "/dashboard" });
    });
  }, [navigate]);

  const signIn = async () => {
    setBusy(true);
    const result = await lovable.auth.signInWithOAuth("google", {
      redirect_uri: window.location.origin,
    });
    if (result.error) {
      setBusy(false);
      toast.error("Не удалось войти. Попробуйте ещё раз.");
      return;
    }
    if (result.redirected) return;
    void navigate({ to: "/dashboard" });
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <Card className="w-full max-w-md">
        <CardHeader className="items-center text-center">
          <span className="mx-auto flex h-11 w-11 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <TrainFront className="h-5 w-5" />
          </span>
          <CardTitle className="mt-3 text-2xl">Ktztrue.kz</CardTitle>
          <CardDescription>{t("tagline")}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <Button className="w-full" size="lg" onClick={signIn} disabled={busy}>
            {t("signIn")}
          </Button>
          <p className="flex items-start gap-2 text-xs text-muted-foreground">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" />
            Доступ к данным предоставляется только сотрудникам. Все действия администраторов фиксируются в
            истории изменений.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
