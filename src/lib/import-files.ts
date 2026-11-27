/** Чтение файлов импорта (CSV/TXT, Excel, Word) в таблицу строк. Только в браузере. */
export type Grid = string[][];

export function parseDelimited(text: string): Grid {
  const firstLine = text.split(/\r?\n/).find((l) => l.trim()) ?? "";
  const delim = firstLine.includes("\t") ? "\t" : firstLine.includes(";") ? ";" : ",";
  const rows: Grid = [];
  let row: string[] = [];
  let cell = "";
  let q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) {
      if (c === '"' && text[i + 1] === '"') { cell += '"'; i++; }
      else if (c === '"') q = false;
      else cell += c;
    } else if (c === '"' && cell === "") q = true;
    else if (c === delim) { row.push(cell); cell = ""; }
    else if (c === "\n" || c === "\r") {
      if (c === "\r" && text[i + 1] === "\n") i++;
      row.push(cell); rows.push(row); row = []; cell = "";
    } else cell += c;
  }
  row.push(cell);
  rows.push(row);
  return rows.map((r) => r.map((c) => c.trim())).filter((r) => r.some(Boolean));
}

export async function readFileToGrid(file: File): Promise<Grid> {
  const name = file.name.toLowerCase();
  if (/\.(xlsx|xls|ods)$/.test(name)) {
    const XLSX = await import("xlsx");
    const wb = XLSX.read(await file.arrayBuffer(), { cellDates: true });
    const grid: Grid = [];
    for (const sn of wb.SheetNames) {
      const ws = wb.Sheets[sn];
      if (!ws) continue;
      const rows = XLSX.utils.sheet_to_json<unknown[]>(ws, { header: 1, raw: true, defval: "" });
      for (const r of rows) {
        const cells = r.map((c) =>
          c instanceof Date
            ? `${c.getFullYear()}-${String(c.getMonth() + 1).padStart(2, "0")}-${String(c.getDate()).padStart(2, "0")}`
            : String(c ?? "").trim(),
        );
        if (cells.some(Boolean)) grid.push(cells);
      }
    }
    return grid;
  }
  if (name.endsWith(".docx")) {
    const mammoth = await import("mammoth");
    const buf = await file.arrayBuffer();
    const { value: html } = await mammoth.convertToHtml({ arrayBuffer: buf });
    const doc = new DOMParser().parseFromString(html, "text/html");
    const trs = Array.from(doc.querySelectorAll("table tr"));
    if (trs.length) {
      return trs
        .map((tr) => Array.from(tr.querySelectorAll("td,th")).map((td) => (td.textContent ?? "").trim()))
        .filter((r) => r.some(Boolean));
    }
    const { value: text } = await mammoth.extractRawText({ arrayBuffer: buf });
    return parseDelimited(text);
  }
  if (name.endsWith(".doc")) throw new Error("Старый формат .doc не поддерживается — сохраните файл как .docx");
  return parseDelimited(await file.text());
}

/** ДД.ММ.ГГГГ / ДД/ММ/ГГГГ / ГГГГ-ММ-ДД → ГГГГ-ММ-ДД; иначе исходная строка. */
export function normalizeDate(v: string): string {
  const s = v.trim();
  if (!s) return "";
  const iso = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (iso) return `${iso[1]}-${iso[2]!.padStart(2, "0")}-${iso[3]!.padStart(2, "0")}`;
  const dmy = s.match(/^(\d{1,2})[./](\d{1,2})[./](\d{2,4})$/);
  if (dmy) {
    const y = dmy[3]!.length === 2 ? `20${dmy[3]}` : dmy[3]!;
    return `${y}-${dmy[2]!.padStart(2, "0")}-${dmy[1]!.padStart(2, "0")}`;
  }
  return s;
}

/** Весь файл как текст для умного разбора: таблицы — строками через « | ». */
export async function readFileToText(file: File): Promise<string> {
  const name = file.name.toLowerCase();
  if (name.endsWith(".docx")) {
    const mammoth = await import("mammoth");
    const buf = await file.arrayBuffer();
    const { value: html } = await mammoth.convertToHtml({ arrayBuffer: buf });
    const doc = new DOMParser().parseFromString(html, "text/html");
    doc.querySelectorAll("tr").forEach((tr) => {
      const cells = Array.from(tr.querySelectorAll("td,th")).map((td) => (td.textContent ?? "").trim());
      tr.replaceWith(doc.createTextNode(cells.join(" | ") + "\n"));
    });
    doc.querySelectorAll("p,li,h1,h2,h3,h4,br").forEach((el) => el.append("\n"));
    return (doc.body.textContent ?? "").replace(/\n{3,}/g, "\n\n").trim();
  }
  if (/\.(xlsx|xls|ods)$/.test(name)) {
    return (await readFileToGrid(file)).map((r) => r.join(" | ")).join("\n");
  }
  if (name.endsWith(".doc")) throw new Error("Старый формат .doc не поддерживается — сохраните файл как .docx");
  return await file.text();
}

/** Режет текст на куски по границам строк; для таблицы повторяет шапку в каждом куске. */
export function chunkText(text: string, size = 12000): string[] {
  const lines = text.split("\n");
  const header = lines[0] && lines[0].includes(" | ") ? lines[0] : "";
  const chunks: string[] = [];
  let cur = "";
  for (const line of lines) {
    if (cur.length + line.length > size && cur) {
      chunks.push(cur);
      cur = header && line !== header ? header + "\n" : "";
    }
    cur += line + "\n";
  }
  if (cur.trim()) chunks.push(cur);
  return chunks;
}
