import { describe, expect, it, vi } from "vitest";
import { detectColumns, parseLocalText, parseTable, prepareTable } from "../lib/import-local";
import { readFileDocument } from "../lib/import-files";
import { needsPdfOcr } from "../lib/import-pdf";
import { orderErrors } from "../lib/import-schema";

describe("free document parsing", () => {
  it("parses a batch locally without requesting a paid service", async () => {
    const fetch = vi.spyOn(globalThis, "fetch").mockRejectedValue(new Error("No paid requests allowed"));
    try {
      const source = 'Номер приказа;Дата;Полный текст\n001/Ц;25.11.2026;Запретить прием к перевозке зерна.\n002/Ц;26.11.2026;Разрешить оформление угля.';
      const doc = await readFileDocument(new File([source], "orders.csv"));
      const table = doc.tables[0];
      if (!table) throw new Error("Missing table");
      const orders = parseTable(prepareTable(table.name, table.grid));
      expect(orders.map((o) => o.number)).toEqual(["001/Ц", "002/Ц"]);
      expect(orders[0]?.kinds).toEqual(["ban_acceptance"]);
      expect(orders[1]?.kinds).toEqual(["permit_registration"]);
      expect(fetch).not.toHaveBeenCalled();
    } finally { fetch.mockRestore(); }
  });
  it("never uses the row counter as the order number", () => {
    expect(detectColumns(["№ п/п", "ПРИКАЗ", "Полный текст"])).toEqual(["ignore", "full_text", "full_text"]);
    const orders = parseTable(prepareTable("test", [["№ п/п", "Полный текст"], ["5", "Запретить прием зерна."]]));
    expect(orders[0]?.number).toBe("");
    expect(orders[0] && orderErrors(orders[0])).toContain("Не указан номер");
  });
  it("keeps leading zero codes, newlines and unmapped exceptions verbatim", () => {
    const orders = parseTable(prepareTable("test", [["Номер приказа", "Полный текст", "Коды грузов", "Дополнение"],
      ["001", "Запретить прием.\nВторой абзац.", "0102", "Кроме станции Илецк-1"]]));
    expect(orders[0]?.cargo_codes).toEqual(["0102"]);
    expect(orders[0]?.full_text).toContain("Запретить прием.\nВторой абзац.");
    expect(orders[0]?.full_text).toContain("Кроме станции Илецк-1");
    expect(orders[0]?.stations_to).toEqual([]);
  });
  it("allows manual mapping of arbitrary headings", () => {
    const table = prepareTable("test", [["A", "B"], ["009/Ц", "Запретить прием зерна."]]);
    expect(parseTable(table)).toEqual([]);
    table.mapping = ["number", "full_text"];
    expect(parseTable(table)[0]?.number).toBe("009/Ц");
  });
  it("separates numbered PDF entries without splitting their amendments", () => {
    const text = 'Справка\n1 Приказ ЦЗД №87 от 10.05.2023г.\nЗапретить прием.\n2 Приказ №3143 от 26.12.2025г.\nПриказ №691 от 10.04.2026г.*\nПриказ №1803 от 14.09.2026г.**\nТребуется согласование.\nПродолжение со следующей страницы.';
    const orders = parseLocalText(text);
    expect(orders.map((o) => o.number)).toEqual(["87", "3143"]);
    expect(orders[0]?.order_date).toBe("2023-05-10");
    expect(orders[1]?.full_text).toContain("Приказ №691");
    expect(orders[1]?.full_text).toContain("Продолжение со следующей страницы.");
  });
  it("keeps unstructured or ambiguous orders for review instead of inventing fields", () => {
    const orders = parseLocalText("Приказ №7\nУсловия работы указаны ниже.\nИсключение: станция Алматы-1, зерно.");
    expect(orders[0]?.kinds).toEqual([]);
    expect(orders[0]?.stations_to).toEqual([]);
    expect(orders[0]?.cargo_names).toEqual([]);
    expect(orders[0]?.valid_from).toBe("");
  });
  it("extracts explicit labeled fields and validity dates", () => {
    const o = parseLocalText("Приказ №009/Ц от 25.11.2026\nЗапретить прием зерна.\nСтанции назначения: Алматы-1; Достык\nГрузы: зерно\nС 26.11.2026 по 31.12.2026\nДо отмены.")[0];
    expect(o?.stations_to).toEqual(["Алматы-1", "Достык"]);
    expect(o?.valid_from).toBe("2026-11-26");
    expect(o?.valid_to).toBe("2026-12-31");
    expect(o?.valid_note).toBe("До отмены");
  });
  it("only requires OCR for a missing or very short text layer", () => {
    expect(needsPdfOcr("Приказ №1\nЗапретить прием к перевозке зерна на станцию Алматы-1.")).toBe(false);
    expect(needsPdfOcr("Логотип")).toBe(true);
  });
  it("reads PDF digit spacing without altering the complete source", () => {
    const source = "1 0   Приказ № 21 77   от   2 3 .11 .2026г.\nЗапретить прием.\n1 1 Приказ № 285 от 16 .02.2026г.\nРазрешить оформление.";
    const orders = parseLocalText(source);
    expect(orders.map((o) => o.number)).toEqual(["2177", "285"]);
    expect(orders.map((o) => o.order_date)).toEqual(["2026-11-23", "2026-02-16"]);
    expect(orders[0]?.full_text).toContain("21 77");
  });
});