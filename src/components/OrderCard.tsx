import type { MouseEvent } from "react";
import { useQuery } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";

import { ShareOrderButton } from "@/components/ShareOrderButton";
import { HighlightText } from "@/components/Highlight";

import { KindBadge, StatusBadge } from "@/components/StatusBadge";
import { formatDate, validityText } from "@/lib/domain";
import { useI18n } from "@/lib/i18n";
import { fetchProfileEmails, type Order } from "@/lib/orders";

function Chips({ label, values }: { label: string; values: string[] }) {
  if (!values.length) return null;
  return (
    <div className="text-xs">
      <span className="text-muted-foreground">{label}: </span>
      <span className="text-foreground">{values.join(", ")}</span>
    </div>
  );
}

export function OrderCard({ order, compact, highlight }: { order: Order; compact?: boolean; highlight?: string[] | undefined }) {
  const { t, lang } = useI18n();
  const authorIds = [order.created_by, order.updated_by].filter((v): v is string => !!v);
  const { data: emails = {} } = useQuery({
    queryKey: ["profile-emails", authorIds],
    queryFn: () => fetchProfileEmails(authorIds),
    enabled: authorIds.length > 0,
    staleTime: 5 * 60 * 1000,
  });
  const authorEmail = order.created_by ? emails[order.created_by] : undefined;
  const editorEmail = order.updated_by ? emails[order.updated_by] : undefined;

  const navigate = useNavigate();
  // Истекает в ближайшие 7 дней — мигающий жёлтый семафор.
  const expiringSoon = (() => {
    if (order.status !== "active" || !order.valid_to) return false;
    const until = new Date();
    until.setDate(until.getDate() + 7);
    const iso = `${until.getFullYear()}-${String(until.getMonth() + 1).padStart(2, "0")}-${String(until.getDate()).padStart(2, "0")}`;
    return order.valid_to <= iso;
  })();
  const open = (e: MouseEvent<HTMLElement>) => {
    const target = e.target as HTMLElement;
    if (target.closest("button, a, input, select")) return;
    if (window.getSelection()?.toString()) return;
    void navigate({ to: "/orders/$id", params: { id: order.id } });
  };

  return (
    <article
      role="link"
      tabIndex={0}
      onClick={open}
      onKeyDown={(e) => {
        if (e.key === "Enter") void navigate({ to: "/orders/$id", params: { id: order.id } });
      }}
      title={t("open")}
      className="panel rail-card wagon-arrive cursor-pointer rounded-xl p-4 transition-all duration-200 hover:-translate-y-px hover:border-primary/60 hover:shadow-[0_0_24px_-8px_var(--primary)] active:translate-x-0.5"
    >
      <div className="flex flex-wrap items-center gap-2">
        <span className="font-mono text-sm font-bold text-primary">№ {order.number}</span>
        <span className="text-xs text-muted-foreground">{formatDate(order.order_date)}</span>
        <StatusBadge status={order.status} lang={lang} />
        {expiringSoon && (
          <span
            className="expiring-signal inline-block h-2.5 w-2.5 rounded-full bg-approval"
            title="Срок действия истекает в ближайшие 7 дней"
          />
        )}
        {order.kinds.map((k) => (
          <KindBadge key={k} kind={k} lang={lang} custom={order.custom_kind} />
        ))}
        <span className="ml-auto">
          <ShareOrderButton order={order} />
        </span>
      </div>

      <h3 className="mt-2 text-base font-semibold text-foreground">
        <HighlightText text={order.title} terms={highlight} />
      </h3>
      <p className="text-xs text-muted-foreground">{validityText(order, lang)}</p>

      {!compact && (
        <div className="mt-3 space-y-1">
          {order.full_text && (
            <p className="text-sm whitespace-pre-line text-foreground">
              <HighlightText text={order.full_text} terms={highlight} />
            </p>
          )}
          <Chips label={t("stationFrom")} values={order.stations_from} />
          <Chips label={t("stationTo")} values={order.stations_to} />
          <Chips label={t("stations")} values={order.stations_any} />
          <Chips label={t("stationCode")} values={order.station_codes} />
          <Chips label={t("wagonKind")} values={order.wagon_kinds} />
          <Chips label={t("wagonType")} values={order.wagon_types} />
          <Chips label={t("ownership")} values={order.wagon_ownership} />
          <Chips label={t("cargo")} values={order.cargo_names} />
          <Chips label={t("cargoCode")} values={order.cargo_codes} />
          <Chips label={t("consignee")} values={order.consignees} />
          <Chips label={t("consignor")} values={order.consignors} />
          <Chips label={t("forwarder")} values={order.forwarders} />
          <Chips label={t("operator")} values={order.operators} />
          <Chips label={t("messageKind")} values={order.message_kinds} />
          <Chips
            label={t("exclusions")}
            values={[...order.station_exclusions, ...order.wagon_exclusions, ...order.cargo_exclusions]}
          />
          {order.approval_with && (
            <div className="text-xs">
              <span className="text-muted-foreground">{t("approvalWith")}: </span>
              <span className="text-foreground">{order.approval_with}</span>
            </div>
          )}
          {order.issued_by && (
            <div className="text-xs">
              <span className="text-muted-foreground">{t("issuedBy")}: </span>
              <span className="text-foreground">{order.issued_by}</span>
            </div>
          )}
          {order.notes && (
            <div className="pt-2 text-sm whitespace-pre-wrap text-foreground">
              <span className="text-xs text-muted-foreground">{t("notes")}: </span>
              {order.notes}
            </div>
          )}
        </div>
      )}

      <div className="mt-3 space-y-0.5 border-t border-border/60 pt-2 font-mono text-[11px] text-muted-foreground">
        <p>
          Добавил: {authorEmail ?? "—"} · {formatDate(order.created_at.slice(0, 10))}
        </p>
        {editorEmail && order.updated_by !== order.created_by ? (
          <p>Изменил: {editorEmail}</p>
        ) : null}
      </div>

    </article>
  );
}
