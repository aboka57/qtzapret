import { Link } from "@tanstack/react-router";
import { LogOut, Menu } from "lucide-react";
import { useState, type ReactNode } from "react";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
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
              ? "bg-primary/90 text-primary-foreground shadow-[inset_0_1px_0_rgba(255,255,255,0.16)]"
              : "text-muted-foreground hover:bg-white/5 hover:text-foreground",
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
  const { user, isStaff, role } = useAuth();
  const [open, setOpen] = useState(false);

  const links: { to: string; label: string }[] = [
    { to: "/dashboard", label: t("nav_dashboard") },
    { to: "/check", label: t("nav_check") },
    { to: "/orders", label: t("nav_orders") },
    { to: "/archive", label: t("nav_archive") },
  ];
  if (isStaff) links.push({ to: "/admin/orders", label: t("nav_admin") });

  const nav = (
    <>
      {links.map((l) => (
        <Link
          key={l.to}
          to={l.to}
          onClick={() => setOpen(false)}
          className="rounded-md px-3 py-2 text-sm font-medium text-muted-foreground transition-all hover:bg-white/5 hover:text-foreground"
          activeProps={{ className: "bg-primary/15 text-primary ring-1 ring-primary/30 shadow-[0_0_16px_-4px_rgba(83,32,192,0.5)]" }}
        >
          {l.label}
        </Link>
      ))}
    </>
  );

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-40 border-b border-border bg-sidebar/90 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-7xl items-center gap-3 px-4">
          <Sheet open={open} onOpenChange={setOpen}>
            <SheetTrigger asChild className="lg:hidden">
              <Button variant="ghost" size="icon" className="text-foreground hover:bg-white/5">
                <Menu className="h-5 w-5" />
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="w-64 border-r-border bg-sidebar/95 p-4 backdrop-blur-xl">
              <div className="mt-8 flex flex-col gap-1">{nav}</div>
            </SheetContent>
          </Sheet>

          <Link to="/" className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center overflow-hidden rounded-full chrome">
              <img
                src="/ktz-logo.png"
                alt="Ktzapret.kz"
                className="h-full w-full object-contain p-0.5"
              />
            </span>
            <span className="chrome-text text-base font-bold tracking-wide">Ktzapret.kz</span>
          </Link>

          <nav className="ml-4 hidden items-center gap-1 lg:flex">{nav}</nav>

          <div className="ml-auto flex items-center gap-2">
            <LangSwitch />
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="outline"
                  size="sm"
                  className="max-w-45 truncate border-border bg-secondary/40 font-mono text-xs text-foreground backdrop-blur-sm hover:bg-white/5"
                >
                  {user?.email}
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent
                align="end"
                className="border-border bg-popover/95 text-popover-foreground backdrop-blur-xl"
              >
                <DropdownMenuItem disabled className="text-xs font-medium text-muted-foreground">
                  {role === "super_admin" ? "Super Admin" : role === "admin" ? "Admin" : "User"}
                </DropdownMenuItem>
                <DropdownMenuItem
                  onClick={async () => {
                    await supabase.auth.signOut();
                    window.location.href = "/";
                  }}
                  className="text-foreground focus:bg-primary/15 focus:text-primary"
                >
                  <LogOut className="mr-2 h-4 w-4" />
                  {t("signOut")}
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-7xl px-4 py-6">{children}</main>
      <footer className="border-t border-border bg-sidebar/40 py-6 text-center text-xs text-muted-foreground backdrop-blur-sm">
        Ktzapret.kz — внутренняя база приказов и ограничений КТЖ
      </footer>
    </div>
  );
}
