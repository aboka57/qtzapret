import Papa from "papaparse";
export { normalizeDate } from "./import-schema";
export type Grid = string[][];
export type FileDocument = { text: string; prose: string; tables: { name: string; grid: Grid }[] };
export const MAX_FILE_BYTES = 20 * 1024 * 1024;
export const MAX_SOURCE_CHARS = 500000;

export function parseDelimited(text: string): Grid {
  const result = Papa.parse<string[]>(text.replace(/^\uFEFF/, ""), { dynamicTyping: false, skipEmptyLines: "greedy" });
  const error = result.errors.find((issue) => issue.code !== "UndetectableDelimiter");
  if (error) throw new Error(`Ошибка в текстовой таблице: ${error.message}`);
  return result.data;
}

export function decodeText(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  if (bytes[0] === 0xff && bytes[1] === 0xfe) return new TextDecoder("utf-16le").decode(bytes);
  if (bytes[0] === 0xfe && bytes[1] === 0xff) return new TextDecoder("utf-16be").decode(bytes);
  try { return new TextDecoder("utf-8", { fatal: true }).decode(bytes); }
  catch { return new TextDecoder("windows-1251").decode(bytes); }
}

/** Keep formatted identifiers, but use underlying date values, never display locale dates. */
export function spreadsheetCell(cell: { v?: unknown; w?: string; t?: string } | undefined): string {
  if (!cell) return "";
  if (cell.v instanceof Date) {
    return `${cell.v.getUTCFullYear()}-${String(cell.v.getUTCMonth() + 1).padStart(2, "0")}-${String(cell.v.getUTCDate()).padStart(2, "0")}`;
  }
  return String(cell.w ?? cell.v ?? "");
}

export async function readFileToText(
  file: File,
  recognize?: (image: string, page: number) => Promise<string>,
  onProgress: (label: string) => void = () => {},
): Promise<string> {
  return (await readFileDocument(file, recognize, onProgress)).text;
}

export async function readFileDocument(
  file: File,
  recognize?: (image: string, page: number) => Promise<string>,
  onProgress: (label: string) => void = () => {},
): Promise<FileDocument> {
  if (file.size > MAX_FILE_BYTES) throw new Error("Файл больше 20 МБ");
  const name = file.name.toLowerCase();
  if (!/\.(xlsx|xls|ods|docx|csv|tsv|txt|pdf)$/.test(name)) throw new Error("Поддерживаются PDF, Excel, Word .docx, CSV, TSV и TXT. Файл .doc пересохраните как .docx.");
  const buffer = await file.arrayBuffer();
  let result = "";
  let prose = "";
  const tables: FileDocument["tables"] = [];
  if (name.endsWith(".pdf")) {
    const { readPdf } = await import("./import-pdf");
    result = await readPdf(buffer, recognize, onProgress);
    prose = result;
  } else if (/\.(xlsx|xls|ods)$/.test(name)) {
    const XLSX = await import("xlsx");
    const workbook = XLSX.read(buffer, { cellDates: true });
    const sections: string[] = [];
    let total = 0;
    for (const sheetName of workbook.SheetNames) {
      const sheet = workbook.Sheets[sheetName];
      if (!sheet?.["!ref"]) continue;
      const range = XLSX.utils.decode_range(sheet["!ref"]);
      if ((range.e.r - range.s.r + 1) * (range.e.c - range.s.c + 1) > 200000) throw new Error("Слишком большая таблица. Разделите файл на несколько частей.");
      const lines: string[] = [];
      const grid: Grid = [];
      for (let r = range.s.r; r <= range.e.r; r++) {
        const cells: string[] = [];
        for (let c = range.s.c; c <= range.e.c; c++) {
          cells.push(spreadsheetCell(sheet[XLSX.utils.encode_cell({ r, c })]));
        }
        if (cells.some((v) => v.trim())) {
          grid.push(cells);
          const line = `Строка ${r + 1}: ${cells.join(" | ")}`;
          total += line.length;
          if (total > MAX_SOURCE_CHARS) throw new Error("В файле больше 500 000 символов. Разделите его на несколько файлов.");
          lines.push(line);
        }
      }
      if (lines.length) sections.push(`Лист: ${sheetName}\n${lines.join("\n")}`);
      if (grid.length) tables.push({ name: sheetName, grid });
    }
    result = sections.join("\n\n");
  } else if (name.endsWith(".docx")) {
    const mammoth = await import("mammoth");
    const { value: html } = await mammoth.convertToHtml({ arrayBuffer: buffer });
    const doc = new DOMParser().parseFromString(html, "text/html");
    doc.querySelectorAll("br").forEach((el) => el.replaceWith(doc.createTextNode("\n")));
    doc.querySelectorAll("p,li,h1,h2,h3,h4").forEach((el) => el.append("\n\n"));
    doc.querySelectorAll("table").forEach((table) => {
      const grid = Array.from(table.rows).map((tr) => Array.from(tr.cells).map((td) => (td.textContent ?? "").trim()));
      tables.push({ name: `Таблица ${tables.length + 1}`, grid });
      table.remove();
    });
    prose = (doc.body.textContent ?? "").replace(/\n{3,}/g, "\n\n").trim();
    result = [prose, ...tables.map((t) => Papa.unparse(t.grid, { delimiter: "\t" }))].filter(Boolean).join("\n\n");
    if (!result && doc.querySelector("img")) throw new Error("В документе только изображения: текст не извлечён. Нужен файл с выделяемым текстом.");
  } else {
    const decoded = decodeText(buffer);
    if (/\.(csv|tsv)$/.test(name)) {
      const grid = parseDelimited(decoded);
      tables.push({ name: file.name, grid });
      result = decoded;
    } else { result = decoded; prose = decoded; }
  }
  if (result.length > MAX_SOURCE_CHARS) throw new Error("В файле больше 500 000 символов. Разделите его на несколько файлов.");
  if (!result.trim()) throw new Error("В файле нет читаемого текста");
  return { text: result, prose, tables };
}

/** Pack whole orders/paragraphs; carry table headings and nearby context, never silently truncate. */
export function chunkText(text: string, size = 38000): string[] {
  if (text.length > MAX_SOURCE_CHARS) throw new Error("Слишком много текста. Разделите его на несколько файлов.");
  const blocks = text.split(/\n\s*\n|\n(?=\s*(?:Строка \d+:|Лист:|(?:Приказ|Телеграмма|Бұйрық)\s*(?:№|номер)))/i);
  const chunks: string[] = [];
  let current = "";
  let context = "";
  for (const block of blocks) {
    if (block.length > 38000) throw new Error("Одна запись длиннее 38 000 символов. Разделите документ по приказам — текст не будет обрезан.");
    if (current && current.length + block.length + 2 > size) {
      chunks.push(current);
      current = context ? `${context}\n\n` : "";
    }
    current += `${block}\n\n`;
    if (/^Лист:/.test(block)) context = block.slice(0, 1500);
    // Word/plain orders retain the final whole paragraph as boundary context.
    else if (!/^Строка \d+:/.test(block) && block.length < 3500) context = block;
  }
  if (current.trim()) chunks.push(current);
  return chunks;
}
