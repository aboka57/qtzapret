import { ChevronLeft, ChevronRight } from "lucide-react";
import { useState } from "react";

import { OrderCard } from "@/components/OrderCard";
import { Button } from "@/components/ui/button";
import type { Order } from "@/lib/orders";

export function OrderCarousel({ orders, highlight }: { orders: Order[]; highlight?: string[] }) {
  const [i, setI] = useState(0);
  if (!orders.length) return null;
  const index = Math.min(i, orders.length - 1);
  const order = orders[index]!;

  return (
    <div className="space-y-3">
      {orders.length > 1 && (
        <div className="glass flex items-center justify-between rounded-xl px-3 py-2">
          <Button
            type="button"
            size="sm"
            variant="ghost"
            className="press"
            onClick={() => setI((v) => (v - 1 + orders.length) % orders.length)}
          >
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <span className="font-mono text-xs tracking-wider text-baby-blue">
            {index + 1} из {orders.length}
          </span>
          <Button
            type="button"
            size="sm"
            variant="ghost"
            className="press"
            onClick={() => setI((v) => (v + 1) % orders.length)}
          >
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      )}
      <OrderCard key={order.id} order={order} highlight={highlight} />
    </div>
  );
}
