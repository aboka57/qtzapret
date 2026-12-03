import { useRouterState } from "@tanstack/react-router";
import { LogOut } from "lucide-react";
import type { ReactNode } from "react";

import { AppSidebar } from "@/components/AppSidebar";
import { CommandPalette } from "@/components/CommandPalette";
import { ExpiryBanner } from "@/components/ExpiryBanner";
import { Logo } from "@/components/Logo";
import { PageTransition } from "@/components/PageTransition";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { SidebarInset, SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { useI18n } from "@/lib/i18n";
import { cn } from "@/lib/utils";

function LangSwitch() {
  const { lang, setLang } = useI18n();
  return (
    <div className="flex overflow-hidden rounded-md border border-border bg-secondary/60 backdrop-blur-sm">
      {(["ru", "kz"] as const).map((l) => (
        <button
          key={l}
          onClick={() => setLang(l)}
          className={cn(
            "px-2.5 py-1 text-xs font-semibold uppercase tracking-wider transition-all",
            lang === l
              ? "bg-primary text-primary-foreground shadow-[0_0_14px_-2px_rgba(80,138,168,0.8)]"
              : "text-muted-foreground hover:bg-primary/10 hover:text-foreground",
          )}
        >
          {l}
        </button>
      ))}
    </div>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const { t } = useI18n();
  const { user, role } = useAuth();
  const pathname = useRouterState({ select: (s) => s.location.pathname });

  return (
    <SidebarProvider>
      <div className="flex min-h-screen w-full">
        <AppSidebar />
        <SidebarInset className="bg-transparent">
          <header className="glass sticky top-0 z-40 flex h-14 min-w-0 items-center gap-2 px-3 transition-shadow duration-300 has-[button:active]:shadow-[0_0_24px_-8px_var(--primary)]">
            <SidebarTrigger
              aria-label="Открыть меню разделов"
              title="Открыть меню разделов"
              className="press relative z-50 h-10 w-10 shrink-0 border border-border/70 bg-secondary/40 text-foreground"
            />
            <Logo className="h-7 sm:h-8" />
            <div className="ml-auto flex min-w-0 shrink-0 items-center gap-2">
              <LangSwitch />
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    variant="outline"
                    size="sm"
                    className="press max-w-20 min-w-0 truncate border-border bg-secondary/40 font-mono text-xs text-foreground min-[480px]:max-w-32 sm:max-w-45"
                  >
                    {user?.email ?? "—"}
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="glass-strong text-popover-foreground">
                  <DropdownMenuItem disabled className="text-xs font-medium text-muted-foreground">
                    {role === "super_admin" ? "Super Admin" : role === "admin" ? "Admin" : "User"}
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    onClick={async () => {
                      await supabase.auth.signOut();
                      window.location.href = "/";
                    }}
                    className="text-foreground focus:bg-primary/20 focus:text-primary"
                  >
                    <LogOut className="mr-2 h-4 w-4" />
                    {t("signOut")}
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </header>

          <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6">
            <ExpiryBanner />
            <PageTransition routeKey={pathname}>{children}</PageTransition>
          </main>
          <CommandPalette />

          <footer className="border-t border-border py-5 text-center text-xs text-muted-foreground">
            QTZapret.kz — внутренняя база приказов и ограничений КТЖ
          </footer>
        </SidebarInset>
      </div>
    </SidebarProvider>
  );
}
