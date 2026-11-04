import { useQuery } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";

import { TagInput } from "@/components/TagInput";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { DatePicker } from "@/components/DatePicker";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import { OPERATIONS, ORDER_KINDS, OWNERSHIP_OPTIONS, STATUSES, VALIDITY_KINDS } from "@/lib/domain";
import { useI18n } from "@/lib/i18n";
import { fetchReference, findDuplicateOrders, logAction, type Order } from "@/lib/orders";

type FormState = {
  number: string;
  order_date: string;
  title: string;
  full_text: string;
  issued_by: string;
  kinds: string[];
  custom_kind: string;
  operations: string[];
  status: string;
  validity_kind: string;
  valid_from: string;
  valid_to: string;
  valid_note: string;
  stations_from: string[];
  stations_to: string[];
  stations_any: string[];
  station_codes: string[];
  station_exclusions: string[];
  wagon_kinds: string[];
  wagon_types: string[];
  wagon_ownership: string[];
  wagon_exclusions: string[];
  cargo_names: string[];
  cargo_codes: string[];
  cargo_exclusions: string[];
  consignees: string[];
  consignors: string[];
  forwarders: string[];
  operators: string[];
  message_kinds: string[];
  approval_with: string;
  notes: string;
};

function toForm(order?: Order | null): FormState {
  return {
    number: order?.number ?? "",
    order_date: order?.order_date ?? "",
    title: order?.title ?? "",
    full_text: order?.full_text ?? "",
    issued_by: order?.issued_by ?? "",
    kinds: order?.kinds ?? [],
    custom_kind: order?.custom_kind ?? "",
    operations: order?.operations ?? [],
    status: order?.status ?? "active",
    validity_kind: order?.validity_kind ?? "unspecified",
    valid_from: order?.valid_from ?? "",
    valid_to: order?.valid_to ?? "",
    valid_note: order?.valid_note ?? "",
    stations_from: order?.stations_from ?? [],
    stations_to: order?.stations_to ?? [],
    stations_any: order?.stations_any ?? [],
    station_codes: order?.station_codes ?? [],
    station_exclusions: order?.station_exclusions ?? [],
    wagon_kinds: order?.wagon_kinds ?? [],
    wagon_types: order?.wagon_types ?? [],
    wagon_ownership: order?.wagon_ownership ?? [],
    wagon_exclusions: order?.wagon_exclusions ?? [],
    cargo_names: order?.cargo_names ?? [],
    cargo_codes: order?.cargo_codes ?? [],
    cargo_exclusions: order?.cargo_exclusions ?? [],
    consignees: order?.consignees ?? [],
    consignors: order?.consignors ?? [],
    forwarders: order?.forwarders ?? [],
    operators: order?.operators ?? [],
    message_kinds: order?.message_kinds ?? [],
    approval_with: order?.approval_with ?? "",
    notes: order?.notes ?? "",
  };
}

export function OrderForm({ order }: { order?: Order | null }) {
  const { t, lang } = useI18n();
  const navigate = useNavigate();
  const [f, setF] = useState<FormState>(toForm(order));
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [dupes, setDupes] = useState<Order[] | null>(null);

  const { data: stations = [] } = useQuery({ queryKey: ["ref", "stations"], queryFn: () => fetchReference("stations") });
  const { data: cargos = [] } = useQuery({ queryKey: ["ref", "cargos"], queryFn: () => fetchReference("cargos") });
  const { data: wagons = [] } = useQuery({
    queryKey: ["ref", "wagon_types"],
    queryFn: () => fetchReference("wagon_types"),
  });

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) => setF((p) => ({ ...p, [key]: value }));
  const toggle = (key: "kinds" | "operations" | "wagon_ownership", value: string) =>
    set(key, f[key].includes(value) ? f[key].filter((v) => v !== value) : [...f[key], value]);

  const save = async () => {
    if (!f.number.trim() || !f.title.trim()) {
      toast.error("Заполните номер и название приказа");
      return;
    }
    if (f.validity_kind === "range" && (!f.valid_from || !f.valid_to)) {
      toast.error("Укажите обе даты срока действия через календарь");
      return;
    }
    if (f.validity_kind === "from_only" && !f.valid_from) {
      toast.error("Укажите дату начала действия через календарь");
      return;
    }
    if (f.valid_from && f.valid_to && f.valid_to < f.valid_from) {
      toast.error("Дата окончания не может быть раньше даты начала");
      return;
    }
    // Дубли-контроль: при создании проверяем активные приказы с тем же номером
    // или тем же сочетанием станция+груз и просим подтверждение.
    if (!order && dupes === null) {
      setBusy(true);
      try {
        const found = await findDuplicateOrders({
          number: f.number,
          stations_to: f.stations_to,
          cargo_names: f.cargo_names,
        });
        if (found.length > 0) {
          setDupes(found);
          setBusy(false);
          return;
        }
        setDupes([]);
      } catch {
        setDupes([]);
      }
      setBusy(false);
    }
    setBusy(true);
    try {
      const payload = {
        ...f,
        order_date: f.order_date || null,
        valid_from: f.valid_from || null,
        valid_to: f.valid_to || null,
        valid_note: f.valid_note || null,
        issued_by: f.issued_by || null,
        custom_kind: f.custom_kind || null,
        approval_with: f.approval_with || null,
        notes: f.notes || null,
      } as never;

      if (order) {
        const { data: me } = await supabase.auth.getUser();
        const { error } = await supabase
          .from("orders")
          .update({ ...(payload as object), updated_by: me.user?.id ?? null } as never)
          .eq("id", order.id);
        if (error) throw error;
        await logAction({ order, action: "updated" });
        toast.success("Приказ обновлён");
        void navigate({ to: "/orders/$id", params: { id: order.id } });
      } else {
        const { data: auth } = await supabase.auth.getUser();
        const { data, error } = await supabase
          .from("orders")
          .insert({ ...(payload as object), created_by: auth.user?.id ?? null } as never)
          .select("id, number")
          .single();
        if (error) throw error;
        await logAction({ order: data as Pick<Order, "id" | "number">, action: "created" });
        toast.success("Приказ добавлен");
        void navigate({ to: "/orders/$id", params: { id: (data as { id: string }).id } });
      }
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Не удалось сохранить приказ");
    } finally {
      setBusy(false);
    }
  };

  const upload = async (file: File) => {
    if (!order) return;
    setUploading(true);
    try {
      const path = `${order.id}/${Date.now()}-${file.name.replace(/[^\w.\-]+/g, "_")}`;
      const { error } = await supabase.storage.from("order-documents").upload(path, file);
      if (error) throw error;
      const { data: auth } = await supabase.auth.getUser();
      await supabase.from("order_attachments").insert({
        order_id: order.id,
        file_path: path,
        file_name: file.name,
        mime_type: file.type,
        size_bytes: file.size,
        uploaded_by: auth.user?.id ?? null,
      });
      await logAction({ order, action: "attachment_added", details: { file: file.name } });
      toast.success("Документ загружен");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Ошибка загрузки");
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle className="text-base">{order ? t("editOrder") : t("newOrder")}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="space-y-1.5">
              <Label className="text-xs text-muted-foreground">{t("orderNumber")} *</Label>
              <Input value={f.number} onChange={(e) => set("number", e.target.value)} />
            </div>
            <DatePicker
              label={t("orderDate")}
              value={f.order_date}
              onChange={(v) => set("order_date", v)}
            />
            <div className="space-y-1.5">
              <Label className="text-xs text-muted-foreground">{t("issuedBy")}</Label>
              <Input value={f.issued_by} onChange={(e) => set("issued_by", e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs text-muted-foreground">{t("status")}</Label>
              <select
                value={f.status}
                onChange={(e) => set("status", e.target.value)}
                className="h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm"
              >
                {STATUSES.map((s) => (
                  <option key={s.value} value={s.value}>
                    {s.label[lang]}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs text-muted-foreground">{t("title")} *</Label>
            <Input value={f.title} onChange={(e) => set("title", e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs text-muted-foreground">{t("fullText")}</Label>
            <Textarea rows={5} value={f.full_text} onChange={(e) => set("full_text", e.target.value)} />
          </div>

          <div>
            <Label className="text-xs text-muted-foreground">{t("kinds")}</Label>
            <div className="mt-2 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {ORDER_KINDS.map((k) => (
                <label key={k.value} className="flex items-center gap-2 text-sm">
                  <Checkbox checked={f.kinds.includes(k.value)} onCheckedChange={() => toggle("kinds", k.value)} />
                  {k.label[lang]}
                </label>
              ))}
            </div>
            {f.kinds.includes("other") && (
              <Input
                className="mt-2"
                placeholder="Укажите тип приказа"
                value={f.custom_kind}
                onChange={(e) => set("custom_kind", e.target.value)}
              />
            )}
          </div>

          <div>
            <Label className="text-xs text-muted-foreground">{t("operation")}</Label>
            <div className="mt-2 flex flex-wrap gap-4">
              {OPERATIONS.map((o) => (
                <label key={o.value} className="flex items-center gap-2 text-sm">
                  <Checkbox
                    checked={f.operations.includes(o.value)}
                    onCheckedChange={() => toggle("operations", o.value)}
                  />
                  {o.label[lang]}
                </label>
              ))}
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="space-y-1.5">
              <Label className="text-xs text-muted-foreground">{t("validityKind")}</Label>
              <select
                value={f.validity_kind}
                onChange={(e) => set("validity_kind", e.target.value)}
                className="h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm"
              >
                {VALIDITY_KINDS.map((v) => (
                  <option key={v.value} value={v.value}>
                    {v.label[lang]}
                  </option>
                ))}
              </select>
            </div>
            <DatePicker label={t("validFrom")} value={f.valid_from} onChange={(v) => set("valid_from", v)} />
            <DatePicker
              label={t("validTo")}
              value={f.valid_to}
              onChange={(v) => set("valid_to", v)}
              error={!!f.valid_from && !!f.valid_to && f.valid_to < f.valid_from}
            />
            <div className="space-y-1.5">
              <Label className="text-xs text-muted-foreground">{t("notes")}</Label>
              <Input
                placeholder="напр. до отмены"
                value={f.valid_note}
                onChange={(e) => set("valid_note", e.target.value)}
              />
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">{t("filters")}</CardTitle>
          <p className="text-xs text-muted-foreground">{t("hintMultiCondition")}</p>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <TagInput
            label={t("stationFrom")}
            values={f.stations_from}
            onChange={(v) => set("stations_from", v)}
            suggestions={stations.map((s) => s.name)}
          />
          <TagInput
            label={t("stationTo")}
            values={f.stations_to}
            onChange={(v) => set("stations_to", v)}
            suggestions={stations.map((s) => s.name)}
          />
          <TagInput
            label={t("stations")}
            values={f.stations_any}
            onChange={(v) => set("stations_any", v)}
            suggestions={stations.map((s) => s.name)}
          />
          <TagInput label={t("stationCode")} values={f.station_codes} onChange={(v) => set("station_codes", v)} />
          <TagInput
            label={`${t("exclusions")}: ${t("stations")}`}
            values={f.station_exclusions}
            onChange={(v) => set("station_exclusions", v)}
          />
          <TagInput
            label={t("wagonKind")}
            values={f.wagon_kinds}
            onChange={(v) => set("wagon_kinds", v)}
            suggestions={wagons.map((w) => w.name)}
          />
          <TagInput
            label={t("wagonType")}
            values={f.wagon_types}
            onChange={(v) => set("wagon_types", v)}
            suggestions={wagons.map((w) => w.name)}
          />
          <TagInput
            label={`${t("exclusions")}: ${t("wagons")}`}
            values={f.wagon_exclusions}
            onChange={(v) => set("wagon_exclusions", v)}
          />
          <TagInput
            label={t("cargo")}
            values={f.cargo_names}
            onChange={(v) => set("cargo_names", v)}
            suggestions={cargos.map((c) => c.name)}
          />
          <TagInput
            label={t("cargoCode")}
            values={f.cargo_codes}
            onChange={(v) => set("cargo_codes", v)}
            suggestions={cargos.map((c) => c.code ?? "").filter(Boolean)}
          />
          <TagInput
            label={`${t("exclusions")}: ${t("cargos")}`}
            values={f.cargo_exclusions}
            onChange={(v) => set("cargo_exclusions", v)}
          />
          <TagInput label={t("consignee")} values={f.consignees} onChange={(v) => set("consignees", v)} />
          <TagInput label={t("consignor")} values={f.consignors} onChange={(v) => set("consignors", v)} />
          <TagInput label={t("forwarder")} values={f.forwarders} onChange={(v) => set("forwarders", v)} />
          <TagInput label={t("operator")} values={f.operators} onChange={(v) => set("operators", v)} />
          <TagInput label={t("messageKind")} values={f.message_kinds} onChange={(v) => set("message_kinds", v)} />
          <div className="space-y-1.5">
            <Label className="text-xs text-muted-foreground">{t("ownership")}</Label>
            <div className="flex flex-wrap gap-3 pt-1">
              {OWNERSHIP_OPTIONS.map((o) => (
                <label key={o.ru} className="flex items-center gap-2 text-sm">
                  <Checkbox
                    checked={f.wagon_ownership.includes(o.ru)}
                    onCheckedChange={() => toggle("wagon_ownership", o.ru)}
                  />
                  {o[lang]}
                </label>
              ))}
            </div>
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs text-muted-foreground">{t("approvalWith")}</Label>
            <Input value={f.approval_with} onChange={(e) => set("approval_with", e.target.value)} />
          </div>
          <div className="space-y-1.5 lg:col-span-3">
            <Label className="text-xs text-muted-foreground">{t("notes")}</Label>
            <Textarea rows={3} value={f.notes} onChange={(e) => set("notes", e.target.value)} />
          </div>
        </CardContent>
      </Card>

      {order && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">{t("attachments")}</CardTitle>
          </CardHeader>
          <CardContent>
            <Input
              type="file"
              disabled={uploading}
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) void upload(file);
                e.target.value = "";
              }}
            />
            {uploading ? <p className="mt-2 font-mono text-xs text-primary signal-live">документ следует по маршруту…</p> : null}
          </CardContent>
        </Card>
      )}

      {dupes && dupes.length > 0 && (
        <Card className="border-approval/50">
          <CardContent className="pt-4">
            <p className="text-sm font-semibold text-foreground">
              Найдены похожие действующие приказы — проверьте, не дубль ли это:
            </p>
            <ul className="mt-2 space-y-1 text-sm">
              {dupes.map((d) => (
                <li key={d.id} className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-xs font-bold text-primary">№ {d.number}</span>
                  <span className="text-muted-foreground">{d.title}</span>
                  <a
                    href={`/orders/${d.id}`}
                    target="_blank"
                    rel="noreferrer"
                    className="text-xs text-primary underline"
                  >
                    открыть
                  </a>
                </li>
              ))}
            </ul>
            <p className="mt-2 text-xs text-muted-foreground">
              Если это всё же новый приказ — нажмите «Сохранить» ещё раз.
            </p>
          </CardContent>
        </Card>
      )}

      <div className="flex gap-2">
        <Button onClick={save} disabled={busy}>
          {busy ? "Сохраняем состав…" : dupes && dupes.length > 0 ? "Сохранить всё равно" : t("save")}
        </Button>
        <Button variant="outline" onClick={() => void navigate({ to: "/admin/orders" })}>
          {t("cancel")}
        </Button>
      </div>
    </div>
  );
}
