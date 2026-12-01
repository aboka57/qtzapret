import { describe, expect, it } from "vitest";
import { chunkText, decodeText, parseDelimited, spreadsheetCell } from "../lib/import-files";
import { importedOrderSchema, normalizeDate, isRealDate, orderErrors, toOrderInsert, isImportStaff } from "../lib/import-schema";

function sample() {
  return importedOrderSchema.parse({
    number: "001/Ц", order_date: "2026-11-25", title: "Запрет", full_text: "Запретить приём зерна на станцию Алматы-1.",
    valid_from: "2026-11-26", valid_to: "2026-12-31", valid_note: "", status: "active", kinds: ["ban_acceptance"], operations: ["acceptance"],
    stations_to: ["Алматы-1"], stations_from: [], stations_any: [], station_codes: ["700100"], station_exclusions: [],
    cargo_names: ["зерно"], cargo_codes: ["0102"], cargo_exclusions: [], wagon_kinds: [], wagon_types: [], wagon_ownership: [], wagon_exclusions: [],
    consignees: [], consignors: [], operators: [], forwarders: [], issued_by: "КТЖ", approval_with: "", notes: "",
  });
}
describe("document import", () => {
  it("preserves semicolons, quoted newlines and leading-zero identifiers in CSV", () => {
    expect(parseDelimited('номер;текст\n001;"Первый абзац; запрет\nВторой абзац"')).toEqual([["номер", "текст"], ["001", "Первый абзац; запрет\nВторой абзац"]]);
  });
  it("reads Windows-1251 Cyrillic text", () => {
    expect(decodeText(new Uint8Array([0xcf, 0xf0, 0xe8, 0xea, 0xe0, 0xe7]).buffer)).toBe("Приказ");
  });
  it("reads Excel dates independently of formatted display", () => {
    expect(spreadsheetCell({ v: new Date("2026-11-25T00:00:00Z"), w: "11/25/26" })).toBe("2026-11-25");
  });
  it("preserves formatted station and cargo codes", () => {
    expect(spreadsheetCell({ v: 102, w: "0102" })).toBe("0102");
  });
  it("normalizes dates without accepting impossible calendar days", () => {
    expect(normalizeDate("25.11.26")).toBe("2026-11-25");
    expect(isRealDate("2026-02-30")).toBe(false);
    expect(isRealDate("2028-02-29")).toBe(true);
  });
  it("keeps every paragraph when chunking a large document", () => {
    const a = "Приказ №1 " + "а".repeat(100);
    const b = "Приказ №2 " + "б".repeat(100);
    const chunks = chunkText(`${a}\n\n${b}`, 150);
    expect(chunks.some((s) => s.includes(a))).toBe(true);
    expect(chunks.some((s) => s.includes(b))).toBe(true);
  });
  it("never truncates an oversized single order", () => {
    expect(() => chunkText("а".repeat(38001))).toThrow();
  });
  it("blocks missing number and unknown order kinds", () => {
    const row = sample(); row.number = ""; row.kinds = ["invented"];
    expect(orderErrors(row).length).toBe(2);
  });
  it("saves all restriction fields but excludes preview metadata", () => {
    const row = { ...sample(), selected: true, saved: false };
    const result = toOrderInsert(row, "id", "user");
    expect(result.cargo_codes).toEqual(["0102"]);
    expect(result.full_text).toBe(row.full_text);
    expect(result.operations).toEqual(["acceptance"]);
    expect(result).not.toHaveProperty("selected");
    expect(result).not.toHaveProperty("saved");
  });
  it("never replaces an unspecified start date with today", () => {
    const row = sample(); row.valid_from = "";
    expect(toOrderInsert(row, "id", "user").valid_from).toBeNull();
  });
  it("normalizes dates edited by the user before persistence", () => {
    const row = sample(); row.order_date = "25.11.26";
    expect(toOrderInsert(row, "id", "user").order_date).toBe("2026-11-25");
  });
  it("only permits existing staff roles to use extraction and OCR", () => {
    expect(isImportStaff(["admin"])).toBe(true);
    expect(isImportStaff(["super_admin"])).toBe(true);
    expect(isImportStaff(["user"])).toBe(false);
    expect(isImportStaff([])).toBe(false);
  });
});
