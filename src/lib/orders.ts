import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";

export type Order = Database["public"]["Tables"]["orders"]["Row"];
export type OrderInsert = Database["public"]["Tables"]["orders"]["Insert"];

export function todayISO() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export async function fetchOrders(opts: { archived?: boolean } = {}) {
  const base = supabase
    .from("orders")
    .select("*")
    .order("order_date", { ascending: false, nullsFirst: false })
    .order("created_at", { ascending: false });

  if (opts.archived) {
    const { data, error } = await base.neq("status", "active");
    if (error) throw error;
    return (data ?? []).concat([]);
  }

  const { data, error } = await base.eq("status", "active");
  if (error) throw error;
  // Просроченные по дате приказы не считаются действующими, даже если
  // ночная автоархивация ещё не отработала.
  const today = todayISO();
  return (data ?? []).filter((o) => !o.valid_to || o.valid_to >= today);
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

export function hasStation(o: Order) {
  return o.stations_to.length + o.stations_any.length + o.station_codes.length > 0;
}

export async function checkRestrictions(params: {
  number?: string;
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
  put("p_number", params.number);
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


export type UserRow = {
  id: string;
  email: string;
  full_name: string | null;
  first_name: string | null;
  last_name: string | null;
  job_title: string | null;
  created_at: string;
  role: "super_admin" | "admin" | "user" | null;
};

export async function fetchAppUsers(): Promise<UserRow[]> {
  const { data, error } = await supabase.rpc("list_app_users");
  if (error) throw error;
  const { data: profiles, error: profileError } = await supabase.from("profiles").select("id,first_name,last_name,job_title");
  if (profileError) throw profileError;
  const byId = new Map((profiles ?? []).map((profile) => [profile.id, profile]));
  return (data ?? []).map((user) => ({
    ...user,
    first_name: byId.get(user.id)?.first_name ?? null,
    last_name: byId.get(user.id)?.last_name ?? null,
    job_title: byId.get(user.id)?.job_title ?? null,
  }));
}

export async function setUserRole(userId: string, role: "admin" | "user") {
  const { error: delErr } = await supabase
    .from("user_roles")
    .delete()
    .eq("user_id", userId)
    .neq("role", "super_admin");
  if (delErr) throw delErr;
  const { error } = await supabase.from("user_roles").insert({ user_id: userId, role });
  if (error) throw error;
}

export async function fetchActorLog(email: string) {
  const { data, error } = await supabase
    .from("audit_log")
    .select("*")
    .eq("actor_email", email)
    .order("created_at", { ascending: false })
    .limit(200);
  if (error) throw error;
  return data ?? [];
}

export async function fetchProfileEmails(ids: (string | null)[]) {
  const unique = Array.from(new Set(ids.filter((v): v is string => !!v)));
  if (!unique.length) return {} as Record<string, string>;
  const { data, error } = await supabase.from("profiles").select("id,email").in("id", unique);
  if (error) return {} as Record<string, string>;
  const map: Record<string, string> = {};
  for (const row of data ?? []) map[row.id] = row.email;
  return map;
}

export type Suggestion = { name: string; code: string | null };

export async function suggestStations(q: string): Promise<Suggestion[]> {
  const { data, error } = await supabase.rpc("suggest_stations", { q });
  if (error) return [];
  return (data ?? []) as Suggestion[];
}

export async function suggestCargos(q: string): Promise<Suggestion[]> {
  const { data, error } = await supabase.rpc("suggest_cargos", { q });
  if (error) return [];
  return (data ?? []) as Suggestion[];
}

export type SiteStats = { active_count: number; last_added: string | null };

export async function fetchSiteStats(): Promise<SiteStats | null> {
  const { data, error } = await supabase.rpc("site_stats");
  if (error || !data?.length) return null;
  return data[0] as SiteStats;
}

/** Активные приказы, срок которых истекает в ближайшие `days` дней. */
export async function fetchExpiringOrders(days = 7): Promise<Order[]> {
  const today = todayISO();
  const until = new Date();
  until.setDate(until.getDate() + days);
  const untilISO = `${until.getFullYear()}-${String(until.getMonth() + 1).padStart(2, "0")}-${String(until.getDate()).padStart(2, "0")}`;
  const { data, error } = await supabase
    .from("orders")
    .select("*")
    .eq("status", "active")
    .gte("valid_to", today)
    .lte("valid_to", untilISO)
    .order("valid_to");
  if (error) return [];
  return data ?? [];
}

export type DuplicateCandidate = {
  id: string;
  number: string;
  stations_to: string[];
  stations_from: string[];
  stations_any: string[];
  station_codes: string[];
};

export type OrderDuplicate = {
  input_id: string;
  order_id: string;
  order_number: string;
  stations: string[];
};

/** Exact duplicate guard shared by manual editing and reviewed file imports. */
export async function findOrderDuplicates(candidates: DuplicateCandidate[]): Promise<OrderDuplicate[]> {
  if (!candidates.length) return [];
  const { data, error } = await supabase.rpc("find_order_duplicates", {
    p_orders: candidates as never,
  });
  if (error) throw error;
  return (data ?? []) as OrderDuplicate[];
}
