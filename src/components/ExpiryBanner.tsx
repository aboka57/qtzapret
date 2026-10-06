import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { AlarmClock } from "lucide-react";

import { useAuth } from "@/hooks/useAuth";
import { fetchExpiringOrders } from "@/lib/orders";

/** Плашка для админов: приказы, срок которых истекает в ближайшие 7 дней. */
export function ExpiryBanner() {
  const { isStaff } = useAuth();
  const { data: expiring = [] } = useQuery({
    queryKey: ["orders", "expiring"],
    queryFn: () => fetchExpiringOrders(7),
    enabled: isStaff,
    staleTime: 5 * 60 * 1000,
  });

  if (!isStaff || expiring.length === 0) return null;

  return (
    <div className="mb-4 flex items-start gap-3 rounded-xl border border-approval/40 bg-approval-soft px-4 py-3">
      <AlarmClock className="mt-0.5 h-5 w-5 shrink-0 text-approval" />
      <div className="text-sm">
        <p className="font-semibold text-foreground">
          Истекает срок у {expiring.length}{" "}
          {expiring.length === 1 ? "приказа" : expiring.length < 5 ? "приказов" : "приказов"} в ближайшие 7 дней
        </p>
        <p className="mt-0.5 text-xs text-muted-foreground">
          {expiring
            .slice(0, 5)
            .map((o) => `№ ${o.number} (до ${o.valid_to})`)
            .join(" · ")}
          {expiring.length > 5 ? ` · ещё ${expiring.length - 5}` : ""}
        </p>
        <Link to="/admin/orders" className="mt-1 inline-block text-xs font-medium text-primary underline">
          Открыть управление приказами
        </Link>
      </div>
    </div>
  );
}
