/** PDF parsing is loaded only on upload; no browser APIs execute during SSR. */
export async function readPdf(
  buffer: ArrayBuffer,
  recognize: ((image: string, page: number) => Promise<string>) | undefined,
  onProgress: (label: string) => void,
): Promise<string> {
  const pdfjs = await import("pdfjs-dist");
  const { default: workerUrl } = await import("pdfjs-dist/build/pdf.worker.min.mjs?url");
  pdfjs.GlobalWorkerOptions.workerSrc = workerUrl;
  const loading = pdfjs.getDocument({ data: buffer });
  const pdf = await loading.promise;
  let worker: import("tesseract.js").Worker | undefined;
  try {
    if (pdf.numPages > 100) throw new Error("В PDF больше 100 страниц. Разделите его на несколько файлов.");
    const pages: string[] = [];
    let total = 0;
    for (let n = 1; n <= pdf.numPages; n++) {
      onProgress(`Читаю PDF: страница ${n} из ${pdf.numPages}`);
      const page = await pdf.getPage(n);
      const content = await page.getTextContent();
      let text = "";
      let lastY: number | undefined;
      for (const item of content.items) {
        if (!("str" in item)) continue;
        const y = item.transform[5];
        if (lastY !== undefined && typeof y === "number" && Math.abs(y - lastY) > 3) text += "\n";
        text += `${item.str} `;
        if (item.hasEOL) text += "\n";
        if (typeof y === "number") lastY = y;
      }
      // Logos and stamps do not turn a readable text page into a scan.
      // Short text layers are recognized locally; paid OCR is never used by the import screen.
      if (needsPdfOcr(text)) {
        onProgress(`Распознаю страницу PDF: ${n} из ${pdf.numPages}`);
        const base = page.getViewport({ scale: 1 });
        const viewport = page.getViewport({ scale: Math.min(2, 2000 / Math.max(base.width, base.height)) });
        const canvas = document.createElement("canvas");
        canvas.width = Math.ceil(viewport.width);
        canvas.height = Math.ceil(viewport.height);
        await page.render({ canvas, viewport }).promise;
        try {
          if (recognize) text = await recognize(canvas.toDataURL("image/jpeg", 0.88), n);
          else {
            if (!worker) {
              const { createWorker } = await import("tesseract.js");
              const { default: workerPath } = await import("tesseract.js/dist/worker.min.js?url");
              worker = await createWorker("rus+kaz+eng", 1, { workerPath, logger: (m) => {
                onProgress(`Распознаю скан ${n}: ${Math.round(m.progress * 100)}%`);
              } });
            }
            const result = await worker.recognize(canvas);
            text = result.data.text;
            if (result.data.confidence < 70) text += "\n[НЕРАЗБОРЧИВО] Низкая точность скана — сверьте с оригиналом.";
          }
          if (!text.trim()) throw new Error(`Не удалось прочитать страницу ${n}. Загрузите более чёткий скан.`);
        } finally { canvas.width = 0; canvas.height = 0; }
      }
      total += text.length;
      if (total > 500000) throw new Error("В PDF больше 500 000 символов. Разделите его на несколько файлов.");
      pages.push(text.trim());
      page.cleanup();
    }
    return pages.join("\n\n");
  } finally {
    await worker?.terminate();
    await loading.destroy();
  }
}

export function needsPdfOcr(text: string): boolean {
  return text.replace(/\s/g, "").length < 40;
}
