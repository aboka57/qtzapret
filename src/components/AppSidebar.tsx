import { Link, useRouterState } from "@tanstack/react-router";
import { Archive, ClipboardList, LayoutDashboard, ScanSearch, Shield, Users } from "lucide-react";

import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@/components/ui/sidebar";
import { useAuth } from "@/hooks/useAuth";
import { useI18n } from "@/lib/i18n";

export function AppSidebar() {
  const { t } = useI18n();
  const { isStaff, isSuper } = useAuth();
  const { state, isMobile, setOpenMobile } = useSidebar();
  const collapsed = state === "collapsed" && !isMobile;
  const pathname = useRouterState({ select: (s) => s.location.pathname });

  const main = [
    { to: "/check", label: t("nav_check"), icon: ScanSearch },
    { to: "/dashboard", label: t("nav_dashboard"), icon: LayoutDashboard },
    { to: "/orders", label: t("nav_orders"), icon: ClipboardList },
    { to: "/archive", label: t("nav_archive"), icon: Archive },
  ];

  const admin = [
    ...(isStaff ? [{ to: "/admin/orders", label: t("admin_orders"), icon: Shield }] : []),
    ...(isStaff ? [{ to: "/admin/users", label: t("admin_users"), icon: Users }] : []),
  ];

  const isActive = (to: string) => pathname === to || pathname.startsWith(`${to}/`);

  const renderItems = (items: typeof main) => (
    <SidebarMenu>
      {items.map((item) => (
        <SidebarMenuItem key={item.to}>
          <SidebarMenuButton asChild isActive={isActive(item.to)} tooltip={item.label}>
            <Link
              to={item.to}
              onClick={() => setOpenMobile(false)}
              className="press relative flex items-center gap-2 data-[active=true]:text-primary-foreground"
            >
              {isActive(item.to) && (
                <span className="absolute top-1 bottom-1 -left-2 w-1 rounded-full bg-primary shadow-[0_0_12px_2px_rgba(80,138,168,0.7)]" />
              )}
              <item.icon className="h-4 w-4 shrink-0" />
              {!collapsed && <span className="truncate">{item.label}</span>}
            </Link>
          </SidebarMenuButton>
        </SidebarMenuItem>
      ))}
    </SidebarMenu>
  );

  return (
    <Sidebar collapsible="icon" className="border-sidebar-border">
      <SidebarHeader>
        <Link to="/" className="flex items-center gap-2.5 px-1 py-1">
          <span className="chrome flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full">
            <img src="/ktz-logo.png" alt="ktzapret.kz" className="h-full w-full object-contain p-0.5" />
          </span>
          {!collapsed && <span className="chrome-text text-sm font-bold tracking-wide">ktzapret.kz</span>}
        </Link>
      </SidebarHeader>

      <SidebarContent>
        <SidebarGroup>
          {!collapsed && <SidebarGroupLabel>{t("nav_dashboard")}</SidebarGroupLabel>}
          <SidebarGroupContent>{renderItems(main)}</SidebarGroupContent>
        </SidebarGroup>

        {admin.length > 0 && (
          <SidebarGroup>
            {!collapsed && <SidebarGroupLabel>{t("nav_admin")}</SidebarGroupLabel>}
            <SidebarGroupContent>{renderItems(admin)}</SidebarGroupContent>
          </SidebarGroup>
        )}
      </SidebarContent>

      <SidebarFooter>
        {!collapsed && (
          <p className="px-2 pb-1 font-mono text-[10px] leading-relaxed text-muted-foreground">
            {isSuper ? "SUPER ADMIN" : isStaff ? "ADMIN" : "USER"}
          </p>
        )}
      </SidebarFooter>
    </Sidebar>
  );
}
