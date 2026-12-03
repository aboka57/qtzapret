import { ORDER_KINDS, OPERATIONS, STATUSES } from "./domain";
import { cleanOrder, importedOrderSchema, listFields, normalizeDate, textFields, type ImportedOrder } from "./import-schema";
import { parseDelimited, type Grid } from "./import-files";

export const columnFields = [...textFields, ["full_text", "Полный текст"], ...listFields,
  ["kinds", "Вид приказа"], ["operations", "Операции"], ["status", "Статус"]] as const;
export type ColumnField = typeof columnFields[number][0];
export type ColumnMap = (ColumnField | "ignore")[];
export type ImportTable = { name: string; grid: Grid; headerRow: number; mapping: ColumnMap };
const normalize = (s: string) => s.toLowerCase().replace(/ё/g, "е").replace(/[^a-zа-яәіңғүұқөһ0-9]/g, "");
const aliases: Partial<Record<ColumnField, string[]>> = {
  number: ["номер приказа", "№ приказа", "номер телеграммы", "номер и дата приказа", "приказ №", "бұйрық нөмірі"],
  order_date: ["дата", "дата издания", "дата документа"],
  full_text: ["текст", "текст приказа", "содержание", "суть ограничения", "текст ограничения", "содержание приказа", "запрет"],
  stations_to: ["станция назначения", "станции назначения"],
  stations_from: ["станция отправления", "станции отправления"],
  cargo_names: ["груз", "род груза", "наименование груза"],
  valid_from: ["дата начала", "начало действия", "с"], valid_to: ["дата окончания", "конец действия", "по", "до"],
  kinds: ["тип приказа", "вид ограничения"], notes: ["примечание"],
};
export function detectColumns(headers: string[]): ColumnMap {
  return headers.map((header) => {
    if (/^\s*(?:приказ|телеграмма)\s*$/iu.test(header)) return "full_text";
    const key = normalize(header);
    // A bare № / № п/п is a row counter, not an order number.
    if (!key || key === "пп" || key === "номерстроки") return "ignore";
    return columnFields.find(([field, label]) => [field, label, ...(aliases[field] ?? [])].some((s) => normalize(s) === key))?.[0] ?? "ignore";
  });
}
export function prepareTable(name: string, grid: Grid): ImportTable {
  let headerRow = 0;
  let mapping: ColumnMap = [];
  let best = -1;
  grid.slice(0, 20).forEach((row, i) => {
    const map = detectColumns(row);
    const score = map.filter((s) => s !== "ignore").length;
    if (score > best) { best = score; headerRow = i; mapping = map; }
  });
  return { name, grid, headerRow, mapping };
}
function emptyOrder(): ImportedOrder {
  const fields: Record<string, unknown> = { status: "active", kinds: [], operations: [] };
  for (const [key] of textFields) fields[key] = "";
  fields["full_text"] = "";
  for (const [key] of listFields) fields[key] = [];
  return importedOrderSchema.parse(fields);
}
const datePattern = "(?:\\d{4}-\\d{2}-\\d{2}|\\d{1,2}[./]\\d{1,2}[./](?:\\d{4}|\\d{2}))";
const orderMarker = /(?:Приказ|Телеграмма|Бұйрық)\s*(?:[А-ЯӘІҢҒҮҰҚӨҺA-Z-]+\s+)?(?:№|номер|нөмірі)[ \t]*([^\s,;:]+(?:[ \t]+\d+)*(?=[ \t]*(?:о[ \t]*т|\r?\n|$))|[^\s,;:]+)/iu;
const sourceDate = "(?:[0-9 \\t]{4,}-[0-9 \\t]{2,}-[0-9 \\t]{2,}|[0-9 \\t]{1,}[./][0-9 \\t]{1,}[./][0-9 \\t]{2,})";
const readSourceDate = (value: string) => normalizeDate(value.replace(/[ \t]/g, ""));
function choices(value: string, items: { value: string; label: { ru: string; kz: string } }[]): string[] {
  return value.split(/[;\n]+/).map((s) => {
    const key = normalize(s);
    return items.find((v) => [v.value, v.label.ru, v.label.kz].some((x) => normalize(x) === key))?.value ?? s.trim();
  }).filter(Boolean);
}
function infer(o: ImportedOrder): ImportedOrder {
  const source = o.full_text;
  const header = orderMarker.exec(source);
  if (!o.number) o.number = (header?.[1] ?? "").replace(/[ \t]/g, "");
  if (!o.order_date && header) {
    o.order_date = readSourceDate(new RegExp(`^[ \\t]*о[ \\t]*т[ \\t]+(${sourceDate})`, "iu").exec(source.slice((header.index ?? 0) + header[0].length))?.[1] ?? "");
  }
  if (!o.valid_from) o.valid_from = normalizeDate(new RegExp(`(?:^|\\s)с\\s+(${datePattern})`, "iu").exec(source)?.[1] ?? "");
  if (!o.valid_to) o.valid_to = normalizeDate(new RegExp(`(?:^|\\s)(?:по|до)\\s+(${datePattern})`, "iu").exec(source)?.[1] ?? "");
  if (!o.valid_note) o.valid_note = /до (?:особого распоряжения|отмены)/iu.exec(source)?.[0] ?? "";
  // Only explicit action clauses are interpreted. Uncertain language stays unclassified for review.
  if (!o.kinds.length) {
    const ban = /(?:^|[\n.!?])\s*(?:с\s+\d[\d./-]*\s+)?(?:запретить|запрещается|запрет на)\s+/iu.test(source);
    const permit = /(?:^|[\n.!?])\s*(?:разрешить|разрешается|разрешение на)\s+/iu.test(source);
    const approval = /(?:^|[\n.!?])\s*(?:требуется согласование|согласовать)(?:\s|[.,;:]|$)/iu.test(source);
    const ops = [
      ["registration", /оформлен/iu], ["acceptance", /при[её]м|принимать/iu], ["redirection", /переадрес/iu],
    ] as const;
    const operations = ops.filter(([, re]) => re.test(source)).map(([op]) => op);
    if (Number(ban) + Number(permit) + Number(approval) === 1) {
      if (approval) o.kinds = ["approval_required"];
      else o.kinds = operations.map((op) => `${ban ? "ban" : "permit"}_${op}`);
      if (!o.operations.length) o.operations = operations;
    }
  }
  // Populate only labeled data; never guess stations, cargo or exclusions from free prose.
  for (const [key, label] of listFields) {
    if (o[key].length) continue;
    const value = new RegExp(`^\\s*${label}\\s*:\\s*(.+)$`, "imu").exec(source)?.[1];
    if (value) o[key] = value.split(/[;\n]+/).map((v) => v.trim()).filter(Boolean);
  }
  if (!o.title) o.title = source.split(/\n/).find((line) => line.trim())?.trim().slice(0, 180) ?? "";
  return cleanOrder(o);
}
export function parseTable(table: ImportTable): ImportedOrder[] {
  if (!table.mapping.some((s) => s === "number" || s === "full_text")) return [];
  const out: ImportedOrder[] = [];
  for (const row of table.grid.slice(table.headerRow + 1)) {
    if (!row.some((s) => s.trim())) continue;
    if (detectColumns(row).filter((s) => s !== "ignore").length >= 2) continue;
    const o = emptyOrder();
    for (const [index, key] of table.mapping.entries()) {
      const value = row[index]?.trim() ?? "";
      if (key === "ignore" || !value) continue;
      if (key === "kinds") o.kinds.push(...choices(value, ORDER_KINDS));
      else if (key === "operations") o.operations.push(...choices(value, OPERATIONS));
      else if (key === "status") {
        const status = choices(value, STATUSES)[0];
        if (status === "active" || status === "expired" || status === "cancelled" || status === "archived" || status === "suspended") o.status = status;
        else o.notes += `\nСтатус из файла: ${value}`;
      } else if (listFields.some(([field]) => field === key)) {
        const listKey = listFields.find(([field]) => field === key)?.[0];
        if (listKey) o[listKey].push(...value.split(/[;\n]+/).map((v) => v.trim()).filter(Boolean));
      } else {
        const field = key as typeof textFields[number][0] | "full_text";
        o[field] = o[field] ? `${o[field]}\n${value}` : value;
      }
    }
    const number = orderMarker.exec(o.number);
    if (number) {
      if (!o.order_date) o.order_date = normalizeDate(new RegExp(`от\\s+(${datePattern})`, "iu").exec(o.number)?.[1] ?? "");
      o.number = number[1] ?? "";
    }
    const inferred = infer(o);
    // Preserve every cell, including unmapped conditions/exceptions, in the complete source.
    inferred.full_text = row.map((cell, i) => cell.trim() ? `${table.grid[table.headerRow]?.[i] || `Колонка ${i + 1}`}: ${cell}` : "").filter(Boolean).join("\n");
    if (!inferred.title) inferred.title = inferred.full_text.slice(0, 180);
    out.push(cleanOrder(inferred));
  }
  return out;
}
export function parseLocalText(source: string): ImportedOrder[] {
  const text = source.trim();
  if (!text) return [];
  // Pasted tables retain quoted line breaks and identifiers through PapaParse.
  if (/^[^\n]*[\t;|]/.test(text)) {
    const grid = parseDelimited(text);
    const table = prepareTable("Текстовая таблица", grid);
    if (table.mapping.some((s) => s === "number" || s === "full_text")) return parseTable(table);
  }
  // Split only at explicit document starts, not referenced amendments within a paragraph.
  const numbered = Array.from(text.matchAll(/^[ \t]*\d(?:[\d \t]*\d)?[.)]?[ \t]+(?:Приказ|Телеграмма|Бұйрық)\s*(?:[А-ЯӘІҢҒҮҰҚӨҺA-Z-]+\s+)?(?:№|номер|нөмірі)\s*[^\s,;:]+/gimu));
  const headers = Array.from(text.matchAll(/^[ \t]*(?:Приказ|Телеграмма|Бұйрық)\s*(?:[А-ЯӘІҢҒҮҰҚӨҺA-Z-]+\s+)?(?:№|номер|нөмірі)\s*[^\s,;:]+/gimu));
  const starts = numbered.length >= 2 ? numbered : headers.filter((header, i) => {
    const previous = headers[i - 1];
    if (!previous) return true;
    const between = text.slice(previous.index + previous[0].length, header.index);
    // Consecutive number/date lines are amendments to one entry, not new orders.
    return between.split("\n").slice(1).some((line) => line.trim());
  });
  if (!starts.length) return [infer({ ...emptyOrder(), full_text: text })];
  return starts.map((start, i) => infer({ ...emptyOrder(), full_text: text.slice(i === 0 ? 0 : start.index, starts[i + 1]?.index ?? text.length).trim() }));
}