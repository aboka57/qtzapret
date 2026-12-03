import { z } from "zod";
import type { OrderInsert } from "./orders";
import { ORDER_KINDS, OPERATIONS } from "./domain";

const text = z.string();
const list = z.array(z.string());
export const importedOrderSchema = z.object({
  number: text, order_date: text, title: text, full_text: text,
  valid_from: text, valid_to: text, valid_note: text,
  status: z.enum(["active", "expired", "cancelled", "archived", "suspended"]),
  kinds: list, operations: list,
  stations_to: list, stations_from: list, stations_any: list, station_codes: list, station_exclusions: list,
  cargo_names: list, cargo_codes: list, cargo_exclusions: list,
  wagon_kinds: list, wagon_types: list, wagon_ownership: list, wagon_exclusions: list,
  consignees: list, consignors: list, operators: list, forwarders: list,
  issued_by: text, approval_with: text, notes: text,
});
export type ImportedOrder = z.infer<typeof importedOrderSchema>;
export type ImportRow = ImportedOrder & {
  id: string;
  selected: boolean;
  saved: boolean;
  duplicate: string | null;
  origin: "table" | "text";
};
export const extractionSchema = z.object({ orders: z.array(importedOrderSchema) });

export const textFields = [
  ["number", "Номер"], ["title", "Название"], ["order_date", "Дата приказа"],
  ["valid_from", "Действует с"], ["valid_to", "Действует до"], ["valid_note", "Условия срока действия"],
  ["issued_by", "Кем издан"], ["approval_with", "С кем согласовать"], ["notes", "Примечания"],
] as const;
export const listFields = [
  ["stations_to", "Станции назначения"], ["stations_from", "Станции отправления"],
  ["stations_any", "Прочие станции"], ["station_codes", "Коды станций"], ["station_exclusions", "Исключения по станциям"],
  ["cargo_names", "Грузы"], ["cargo_codes", "Коды грузов"], ["cargo_exclusions", "Исключения по грузам"],
  ["wagon_kinds", "Род вагонов"], ["wagon_types", "Тип вагонов"], ["wagon_ownership", "Принадлежность / состояние вагонов"],
  ["wagon_exclusions", "Исключения по вагонам"], ["consignees", "Грузополучатели"], ["consignors", "Грузоотправители"],
  ["operators", "Операторы"], ["forwarders", "Экспедиторы"],
] as const;

export function normalizeDate(value: string): string {
  const s = value.trim();
  if (!s) return "";
  const iso = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(s);
  if (iso?.[1] && iso[2] && iso[3]) return `${iso[1]}-${iso[2].padStart(2, "0")}-${iso[3].padStart(2, "0")}`;
  const dmy = /^(\d{1,2})[./](\d{1,2})[./](\d{2}|\d{4})$/.exec(s);
  if (dmy?.[1] && dmy[2] && dmy[3]) return `${dmy[3].length === 2 ? `20${dmy[3]}` : dmy[3]}-${dmy[2].padStart(2, "0")}-${dmy[1].padStart(2, "0")}`;
  return s;
}
export function isRealDate(s: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const d = new Date(`${s}T00:00:00Z`);
  return Number.isFinite(d.getTime()) && d.toISOString().slice(0, 10) === s;
}
export function orderErrors(o: ImportedOrder): string[] {
  const errors: string[] = [];
  if (!o.number.trim()) errors.push("Не указан номер");
  if (!o.title.trim()) errors.push("Не указано название");
  if (!o.full_text.trim()) errors.push("Нет полного текста");
  for (const key of ["order_date", "valid_from", "valid_to"] as const) {
    if (o[key] && !isRealDate(normalizeDate(o[key]))) errors.push(`Некорректная дата: ${o[key]}`);
  }
  const from = normalizeDate(o.valid_from);
  const to = normalizeDate(o.valid_to);
  if (isRealDate(from) && isRealDate(to) && from > to) errors.push("Начало действия позже окончания");
  if (!o.kinds.length) errors.push("Укажите вид приказа");
  if (o.kinds.some((k) => !ORDER_KINDS.some((item) => item.value === k))) errors.push("Неизвестный вид приказа");
  if (o.operations.some((k) => !OPERATIONS.some((item) => item.value === k))) errors.push("Неизвестная операция");
  return errors;
}
export function importRowErrors(row: ImportRow): string[] {
  return [...orderErrors(row), ...(row.duplicate ? [row.duplicate] : [])];
}
export function cleanOrder(o: ImportedOrder): ImportedOrder {
  const parsed = importedOrderSchema.parse(o);
  for (const [key] of listFields) parsed[key] = parsed[key].map((value) => value.trim()).filter(Boolean);
  return {
    ...parsed, number: o.number.replace(/^№\s*/, "").trim(),
    order_date: normalizeDate(o.order_date), valid_from: normalizeDate(o.valid_from), valid_to: normalizeDate(o.valid_to),
  };
}
export function toOrderInsert(o: ImportedOrder, id: string, userId: string): OrderInsert {
  o = cleanOrder(o);
  return {
    ...o, id, created_by: userId,
    order_date: o.order_date || null, valid_from: o.valid_from || null, valid_to: o.valid_to || null,
    valid_note: o.valid_note || null, issued_by: o.issued_by || null, approval_with: o.approval_with || null,
    notes: o.notes || null,
    validity_kind: o.valid_to ? "range" : o.valid_from ? "from_only" : "unspecified",
  };
}
export function isImportStaff(roles: string[]): boolean {
  return roles.some((role) => role === "admin" || role === "super_admin");
}
