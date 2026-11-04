import type { ReactNode } from "react";

/** Подсвечивает в тексте все вхождения переданных слов (без учёта регистра). */
export function HighlightText({ text, terms }: { text: string; terms?: string[] | undefined }) {
  const words = (terms ?? [])
    .map((t) => t.trim())
    .filter((t) => t.length >= 2)
    .sort((a, b) => b.length - a.length);
  if (!words.length || !text) return <>{text}</>;

  const escaped = words.map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  const re = new RegExp(`(${escaped.join("|")})`, "giu");
  const parts = text.split(re);

  const out: ReactNode[] = parts.map((part, i) =>
    i % 2 === 1 ? (
      <mark key={i} className="rounded-sm bg-primary/30 px-0.5 text-foreground">
        {part}
      </mark>
    ) : (
      <span key={i}>{part}</span>
    ),
  );
  return <>{out}</>;
}
