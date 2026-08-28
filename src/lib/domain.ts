export type Lang = "ru" | "kz";

export type Bilingual = { ru: string; kz: string };

export const ORDER_KINDS: { value: string; label: Bilingual; group: "ban" | "permit" | "approval" | "restriction" | "other" }[] = [
  { value: "ban_registration", group: "ban", label: { ru: "Запрет на оформление", kz: "Ресімдеуге тыйым" } },
  { value: "ban_acceptance", group: "ban", label: { ru: "Запрет на приём к перевозке", kz: "Тасымалдауға қабылдауға тыйым" } },
  { value: "ban_redirection", group: "ban", label: { ru: "Запрет на переадресовку", kz: "Қайта мекендеуге тыйым" } },
  {
    value: "ban_registration_redirection",
    group: "ban",
    label: { ru: "Запрет на оформление и переадресовку", kz: "Ресімдеуге және қайта мекендеуге тыйым" },
  },
  { value: "permit_registration", group: "permit", label: { ru: "Разрешение на оформление", kz: "Ресімдеуге рұқсат" } },
  { value: "permit_acceptance", group: "permit", label: { ru: "Разрешение на приём к перевозке", kz: "Тасымалдауға қабылдауға рұқсат" } },
  { value: "permit_redirection", group: "permit", label: { ru: "Разрешение на переадресовку", kz: "Қайта мекендеуге рұқсат" } },
  { value: "approval_required", group: "approval", label: { ru: "Необходимость согласования", kz: "Келісу қажеттігі" } },
  { value: "temporary_restriction", group: "restriction", label: { ru: "Временное ограничение", kz: "Уақытша шектеу" } },
  { value: "partial_restriction", group: "restriction", label: { ru: "Частичное ограничение", kz: "Ішінара шектеу" } },
  { value: "one_time_permit", group: "permit", label: { ru: "Разовое разрешение", kz: "Бір жолғы рұқсат" } },
  { value: "other", group: "other", label: { ru: "Другой приказ (указать вручную)", kz: "Басқа бұйрық (қолмен көрсету)" } },
];

export const OPERATIONS: { value: string; label: Bilingual }[] = [
  { value: "registration", label: { ru: "Оформление", kz: "Ресімдеу" } },
  { value: "acceptance", label: { ru: "Приём к перевозке", kz: "Тасымалдауға қабылдау" } },
  { value: "redirection", label: { ru: "Переадресовка", kz: "Қайта мекендеу" } },
  { value: "other", label: { ru: "Другое", kz: "Басқа" } },
];

export const STATUSES: { value: string; label: Bilingual }[] = [
  { value: "active", label: { ru: "Действует", kz: "Қолданыста" } },
  { value: "expired", label: { ru: "Истёк", kz: "Мерзімі бітті" } },
  { value: "cancelled", label: { ru: "Отменён", kz: "Күші жойылды" } },
  { value: "archived", label: { ru: "Архивный", kz: "Мұрағаттық" } },
  { value: "suspended", label: { ru: "Временно приостановлен", kz: "Уақытша тоқтатылған" } },
];

export const VALIDITY_KINDS: { value: string; label: Bilingual }[] = [
  { value: "range", label: { ru: "Дата от и до", kz: "Басталу және аяқталу күні" } },
  { value: "from_only", label: { ru: "Только дата от", kz: "Тек басталу күні" } },
  { value: "unspecified", label: { ru: "Не уточняется", kz: "Нақтыланбаған" } },
];

export const OWNERSHIP_OPTIONS: Bilingual[] = [
  { ru: "Порожние", kz: "Бос" },
  { ru: "Гружёные", kz: "Жүктелген" },
  { ru: "Собственные", kz: "Меншікті" },
  { ru: "Арендованные", kz: "Жалға алынған" },
  { ru: "Инвентарные", kz: "Инвентарлық" },
];

export const ROLES: { value: string; label: Bilingual }[] = [
  { value: "super_admin", label: { ru: "Супер-администратор", kz: "Супер-әкімші" } },
  { value: "admin", label: { ru: "Администратор", kz: "Әкімші" } },
  { value: "user", label: { ru: "Пользователь", kz: "Пайдаланушы" } },
];

export function labelOf(
  list: { value: string; label: Bilingual }[],
  value: string | null | undefined,
  lang: Lang,
): string {
  if (!value) return "";
  const found = list.find((i) => i.value === value);
  return found ? found.label[lang] : value;
}

export function kindGroup(kind: string): "ban" | "permit" | "approval" | "restriction" | "other" {
  return ORDER_KINDS.find((k) => k.value === kind)?.group ?? "other";
}

export type ResultKind = "none" | "ban" | "approval" | "multiple";

export function resolveResult(orders: { kinds: string[] }[]): ResultKind {
  if (!orders.length) return "none";
  const groups = new Set(orders.flatMap((o) => o.kinds.map(kindGroup)));
  const hasBan = groups.has("ban") || groups.has("restriction");
  const hasApproval = groups.has("approval");
  const hasPermit = groups.has("permit");
  if (orders.length > 1 && [hasBan, hasApproval, hasPermit].filter(Boolean).length > 1) return "multiple";
  if (hasBan) return "ban";
  if (hasApproval) return "approval";
  if (hasPermit) return "multiple";
  return "multiple";
}

export function formatDate(value?: string | null): string {
  if (!value) return "—";
  const [y, m, d] = value.slice(0, 10).split("-");
  return `${d}.${m}.${y}`;
}

export function formatDateTime(value?: string | null): string {
  if (!value) return "—";
  const dt = new Date(value);
  return dt.toLocaleString("ru-RU", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" });
}

export function validityText(
  order: { validity_kind: string; valid_from: string | null; valid_to: string | null; valid_note: string | null },
  lang: Lang,
): string {
  if (order.validity_kind === "range" && order.valid_to) {
    return `${lang === "ru" ? "с" : "бастап"} ${formatDate(order.valid_from)} ${lang === "ru" ? "по" : "дейін"} ${formatDate(order.valid_to)}`;
  }
  if (order.validity_kind === "from_only" || (order.valid_from && !order.valid_to)) {
    const base = `${lang === "ru" ? "с" : "бастап"} ${formatDate(order.valid_from)}`;
    return order.valid_note ? `${base} — ${order.valid_note}` : base;
  }
  return lang === "ru" ? "Срок действия не уточняется" : "Қолданылу мерзімі нақтыланбаған";
}
