/** PDF parsing is loaded only on upload; no browser APIs execute during SSR. */
export async function readPdf(
  buffer: ArrayBuffer,
  recognize: (image: string, page: number) => Promise<string>,
  onProgress: (label: string) => void,
): Promise<string> {
  const pdfjs = await import("pdfjs-dist");
  const { default: workerUrl } = await import("pdfjs-dist/build/pdf.worker.min.mjs?url");
  pdfjs.GlobalWorkerOptions.workerSrc = workerUrl;
  const loading = pdfjs.getDocument({ data: buffer });
  const pdf = await loading.promise;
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
      // Scans and image regions may carry restrictions omitted from the text layer.
      const ops = await page.getOperatorList();
      const hasImages = ops.fnArray.some((op) => [pdfjs.OPS.paintImageXObject, pdfjs.OPS.paintInlineImageXObject, pdfjs.OPS.paintImageMaskXObject].includes(op));
      if (text.trim().length < 40 || hasImages) {
        onProgress(`Распознаю страницу PDF: ${n} из ${pdf.numPages}`);
        const base = page.getViewport({ scale: 1 });
        const viewport = page.getViewport({ scale: Math.min(2, 2000 / Math.max(base.width, base.height)) });
        const canvas = document.createElement("canvas");
        canvas.width = Math.ceil(viewport.width);
        canvas.height = Math.ceil(viewport.height);
        await page.render({ canvas, viewport }).promise;
        text = await recognize(canvas.toDataURL("image/jpeg", 0.88), n);
        canvas.width = 0; canvas.height = 0;
      }
      total += text.length;
      if (total > 500000) throw new Error("В PDF больше 500 000 символов. Разделите его на несколько файлов.");
      pages.push(text.trim());
      page.cleanup();
    }
    return pages.join("\n\n");
  } finally {
    await loading.destroy();
  }
}
