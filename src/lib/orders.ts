import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";

export type Order = Database["public"]["Tables"]["orders"]["Row"];
export type OrderInsert = Database["public"]["Tables"]["orders"]["Insert"];

export async function fetchOrders(opts: { archived?: boolean } = {}) {
  const query = supabase
    .from("orders")
    .select("*")
    .order("order_date", { ascending: false, nullsFirst: false })
    .order("created_at", { ascending: false });
  const { data, error } = opts.archived
    ? await query.neq("status", "active")
    : await query.eq("status", "active");
  if (error) throw error;
  return data;
}

export async function fetchAllOrders(): Promise<Order[]> {
  const { data, error } = await supabase
    .from("orders")
    .select("*")
    .order("order_date", { ascending: false, nullsFirst: false })
    .order("created_at", { ascending: false });
  if (error) throw error;
  return data ?? [];
}


export async function fetchOrder(id: string) {
  const { data, error } = await supabase.from("orders").select("*").eq("id", id).maybeSingle();
  if (error) throw error;
  return data;
}

export async function fetchAttachments(orderId: string) {
  const { data, error } = await supabase
    .from("order_attachments")
    .select("*")
    .eq("order_id", orderId)
    .order("created_at");
  if (error) throw error;
  return data;
}

export async function fetchOrderHistory(orderId: string) {
  const { data, error } = await supabase
    .from("audit_log")
    .select("*")
    .eq("order_id", orderId)
    .order("created_at", { ascending: false });
  if (error) throw error;
  return data;
}

export type RefTable = "stations" | "cargos" | "wagon_types" | "railway_admins";

export type ReferenceRow = {
  id: string;
  name: string;
  code?: string | null;
  region?: string | null;
  category?: string | null;
  group_name?: string | null;
  created_at: string;
};

export async function fetchReference(table: RefTable): Promise<ReferenceRow[]> {
  const { data, error } = await supabase.from(table).select("*").order("name");
  if (error) throw error;
  return (data ?? []) as ReferenceRow[];
}


export async function logAction(params: {
  order?: Pick<Order, "id" | "number"> | null;
  action: string;
  details?: Record<string, unknown>;
}) {
  const { data: auth } = await supabase.auth.getUser();
  await supabase.from("audit_log").insert({
    order_id: params.order?.id ?? null,
    order_number: params.order?.number ?? null,
    action: params.action,
    details: (params.details ?? {}) as never,
    actor_id: auth.user?.id ?? null,
    actor_email: auth.user?.email ?? null,
  });
}

export function orderHaystack(o: Order) {
  return o.search_text ?? "";
}

export function matchesQuery(o: Order, q: string) {
  const tokens = q
    .toLowerCase()
    .split(/[\s,]+/)
    .map((t) => t.trim())
    .filter(Boolean);
  if (!tokens.length) return true;
  const hay = orderHaystack(o);
  return tokens.every((tok) => hay.includes(tok));
}

export async function checkRestrictions(params: {
  station_from?: string;
  station_to?: string;
  wagon_kind?: string;
  wagon_type?: string;
  cargo?: string;
  cargo_code?: string;
  consignee?: string;
  consignor?: string;
  operation?: string;
  date?: string;
}) {
  const args: Record<string, string> = {};
  const put = (key: string, value?: string) => {
    if (value && value.trim()) args[key] = value.trim();
  };
  put("p_station_from", params.station_from);
  put("p_station_to", params.station_to);
  put("p_wagon_kind", params.wagon_kind);
  put("p_wagon_type", params.wagon_type);
  put("p_cargo", params.cargo);
  put("p_cargo_code", params.cargo_code);
  put("p_consignee", params.consignee);
  put("p_consignor", params.consignor);
  put("p_operation", params.operation);
  put("p_date", params.date);

  const { data, error } = await supabase.rpc(
    "check_restrictions",
    args as unknown as Record<string, never>,
  );

  if (error) throw error;

  return (data ?? []) as Order[];
}
