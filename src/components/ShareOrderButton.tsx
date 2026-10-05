import { Share2 } from "lucide-react";
import QRCode from "qrcode";
import { useState, type MouseEvent } from "react";
import { toast } from "sonner";

import { LOGO_URL } from "@/components/Logo";
import { formatDate, ORDER_KINDS, validityText } from "@/lib/domain";
import type { Order } from "@/lib/orders";

const C = {
  bg: "#031927",
  panel: "#0a2a3d",
  primary: "#508aa8",
  baby: "#9dd1f1",
  pale: "#c8e0f4",
  ban: "#ba1200",
};

function kindLabel(o: Order) {
  return o.kinds
    .map((k) => (k === "other" && o.custom_kind ? o.custom_kind : ORDER_KINDS.find((x) => x.value === k)?.label.ru ?? k))
    .join(" · ");
}

function wrap(ctx: CanvasRenderingContext2D, text: string, maxW: number, maxLines: number) {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let line = "";
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width > maxW && line) {
      lines.push(line);
      line = w;
      if (lines.length === maxLines) break;
    } else line = test;
  }
  if (lines.length < maxLines && line) lines.push(line);
  if (lines.length === maxLines && words.join(" ").length > lines.join(" ").length) {
    lines[maxLines - 1] = `${lines[maxLines - 1]!.replace(/.{0,2}$/, "")}…`;
  }
  return lines;
}

function loadImage(src: string) {
  return new Promise<HTMLImageElement | null>((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

async function renderCard(o: Order): Promise<Blob | null> {
  const W = 1080;
  const H = 1350;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  const orderUrl = `${window.location.origin}/orders/${o.id}`;

  // background + aurora
  ctx.fillStyle = C.bg;
  ctx.fillRect(0, 0, W, H);
  const g = ctx.createRadialGradient(W / 2, -100, 50, W / 2, -100, 900);
  g.addColorStop(0, "rgba(80,138,168,0.45)");
  g.addColorStop(1, "rgba(3,25,39,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);

  // logo
  const logo = await loadImage(LOGO_URL);
  if (logo) {
    const lw = 620;
    const lh = (logo.height / logo.width) * lw;
    ctx.drawImage(logo, (W - lw) / 2, 60, lw, lh);
  }

  // glass panel
  const px = 60;
  const py = 280;
  const pw = W - 120;
  const ph = H - 380;
  ctx.fillStyle = "rgba(200,224,244,0.06)";
  ctx.strokeStyle = "rgba(157,209,241,0.35)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(px, py, pw, ph, 32);
  ctx.fill();
  ctx.stroke();

  const isBan = o.kinds.some((k) => k.includes("ban"));
  let y = py + 80;
  const x = px + 50;
  const maxW = pw - 100;

  ctx.font = "bold 52px 'JetBrains Mono', monospace";
  ctx.fillStyle = C.primary;
  ctx.fillText(`№ ${o.number}`, x, y);
  ctx.font = "32px Manrope, sans-serif";
  ctx.fillStyle = C.pale;
  ctx.textAlign = "right";
  ctx.fillText(formatDate(o.order_date), px + pw - 50, y);
  ctx.textAlign = "left";

  y += 60;
  const kl = kindLabel(o);
  if (kl) {
    ctx.font = "bold 30px Manrope, sans-serif";
    const tw = Math.min(ctx.measureText(kl).width + 40, maxW);
    ctx.fillStyle = isBan ? "rgba(186,18,0,0.25)" : "rgba(80,138,168,0.25)";
    ctx.strokeStyle = isBan ? C.ban : C.primary;
    ctx.beginPath();
    ctx.roundRect(x, y, tw, 52, 26);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = isBan ? "#ff8a7a" : C.baby;
    ctx.fillText(kl, x + 20, y + 36, maxW - 40);
    y += 100;
  }

  ctx.font = "bold 44px Unbounded, Manrope, sans-serif";
  ctx.fillStyle = C.pale;
  for (const l of wrap(ctx, o.title, maxW, 4)) {
    ctx.fillText(l, x, y);
    y += 58;
  }

  y += 10;
  ctx.font = "30px Manrope, sans-serif";
  ctx.fillStyle = C.baby;
  ctx.fillText(validityText(o, "ru"), x, y, maxW);
  y += 60;

  if (o.full_text && y < py + ph - 330) {
    ctx.font = "bold 28px Manrope, sans-serif";
    ctx.fillStyle = C.primary;
    ctx.fillText("ТЕКСТ ПРИКАЗА", x, y);
    y += 42;
    ctx.font = "27px Manrope, sans-serif";
    ctx.fillStyle = C.pale;
    const availableLines = Math.max(2, Math.floor((py + ph - 330 - y) / 37));
    for (const l of wrap(ctx, o.full_text, maxW, availableLines)) {
      ctx.fillText(l, x, y);
      y += 37;
    }
    y += 24;
  }

  const rows: [string, string[]][] = [
    ["Станции", [...o.stations_to, ...o.stations_any]],
    ["Груз", o.cargo_names],
    ["Вагоны", [...o.wagon_kinds, ...o.wagon_types]],
    ["Получатели", o.consignees],
  ];
  for (const [label, vals] of rows) {
    if (!vals.length || y > py + ph - 120) continue;
    ctx.font = "bold 28px Manrope, sans-serif";
    ctx.fillStyle = C.primary;
    ctx.fillText(label.toUpperCase(), x, y);
    y += 40;
    ctx.font = "30px Manrope, sans-serif";
    ctx.fillStyle = C.pale;
    for (const l of wrap(ctx, vals.join(", "), maxW, 2)) {
      ctx.fillText(l, x, y);
      y += 40;
    }
    y += 20;
  }

  const qrDataUrl = await QRCode.toDataURL(orderUrl, {
    width: 180,
    margin: 2,
    color: { dark: C.bg, light: C.pale },
  });
  const qr = await loadImage(qrDataUrl);
  if (qr) {
    ctx.fillStyle = C.pale;
    ctx.beginPath();
    ctx.roundRect(W - 250, H - 270, 190, 190, 16);
    ctx.fill();
    ctx.drawImage(qr, W - 245, H - 265, 180, 180);
    ctx.font = "22px Manrope, sans-serif";
    ctx.fillStyle = C.baby;
    ctx.textAlign = "right";
    ctx.fillText("Открыть приказ", W - 60, H - 50);
  }

  ctx.font = "26px 'JetBrains Mono', monospace";
  ctx.fillStyle = "rgba(200,224,244,0.6)";
  ctx.textAlign = "left";
  ctx.fillText("QTZapret.kz", 60, H - 50);

  return new Promise((resolve) => canvas.toBlob((b) => resolve(b), "image/png"));
}

export function ShareOrderButton({ order }: { order: Order }) {
  const [busy, setBusy] = useState(false);

  const share = async (e: MouseEvent) => {
    e.stopPropagation();
    setBusy(true);
    const url = `${window.location.origin}/orders/${order.id}`;
    const text = `Приказ № ${order.number} — ${order.title}\n${url}`;
    try {
      const blob = await renderCard(order);
      const file = blob ? new File([blob], `prikaz-${order.number}.png`, { type: "image/png" }) : null;
      if (file && navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], text, title: `Приказ № ${order.number}` });
        return;
      }
      if (blob) {
        const a = document.createElement("a");
        a.href = URL.createObjectURL(blob);
        a.download = `prikaz-${order.number}.png`;
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 2000);
      }
      await navigator.clipboard?.writeText(text).catch(() => undefined);
      toast.success("Картинка сохранена, ссылка скопирована");
    } catch (err) {
      if ((err as Error)?.name !== "AbortError") toast.error("Не удалось поделиться");
    } finally {
      setBusy(false);
    }
  };

  return (
    <button
      type="button"
      onClick={share}
      disabled={busy}
      aria-label="Поделиться"
      className="press rail-card inline-flex items-center gap-1 rounded-md border border-border bg-secondary/40 px-2 py-1 text-[11px] text-foreground transition-colors hover:border-primary hover:text-primary disabled:opacity-60"
    >
      <Share2 className="h-3.5 w-3.5" />
      {busy ? "…" : "Поделиться"}
    </button>
  );
}
