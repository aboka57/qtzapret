import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ORDER_KINDS, OPERATIONS, STATUSES } from "@/lib/domain";
import { listFields, textFields, importRowErrors, type ImportRow } from "@/lib/import-schema";

export function ImportOrderReview({ row, index, disabled, onChange }: {
  row: ImportRow; index: number; disabled: boolean; onChange: (row: ImportRow) => void;
}) {
  const errors = importRowErrors(row);
  return (
    <details className="wagon-arrive rounded-lg border border-border bg-card p-3">
      <summary className="cursor-pointer break-words text-sm text-foreground">
        <span className="font-mono text-primary">{index + 1}. № {row.number || "—"}</span>{" "}{row.title || "Без названия"}
        <span className="ml-2 text-xs text-muted-foreground">{row.saved ? "Сохранён" : errors.length ? `Ошибок: ${errors.length}` : "Готов к сохранению"}</span>
      </summary>
      <div className="mt-4 space-y-4">
        <label className="flex items-center gap-2 text-sm">
          <Checkbox checked={row.selected} disabled={disabled || row.saved} onCheckedChange={(v) => onChange({ ...row, selected: v === true })} />
          Включить в импорт
        </label>
        {errors.length > 0 && <ul className="list-inside list-disc text-xs text-ban">{errors.map((error) => <li key={error}>{error}</li>)}</ul>}
        {row.full_text.includes("[НЕРАЗБОРЧИВО]") && <p className="text-xs text-ban">В скане есть неразборчивые участки — сверьте с оригиналом.</p>}
        <div className="grid gap-3 sm:grid-cols-2">
          {textFields.map(([key, label]) => <label key={key} className="space-y-1 text-xs text-muted-foreground">
            <span>{label}</span>
            <Input aria-label={`${label} приказа ${index + 1}`} value={row[key]} disabled={disabled || row.saved} onChange={(e) => onChange({ ...row, [key]: e.target.value })} />
          </label>)}
          <label className="space-y-1 text-xs text-muted-foreground">
            <span>Статус</span>
            <Select value={row.status} disabled={disabled || row.saved} onValueChange={(value) => {
              if (value === "active" || value === "expired" || value === "cancelled" || value === "archived" || value === "suspended") {
                onChange({ ...row, status: value });
              }
            }}>
              <SelectTrigger aria-label={`Статус приказа ${index + 1}`}><SelectValue /></SelectTrigger>
              <SelectContent>{STATUSES.map((s) => <SelectItem key={s.value} value={s.value}>{s.label.ru}</SelectItem>)}</SelectContent>
            </Select>
          </label>
        </div>
        <fieldset className="space-y-2"><legend className="mb-2 text-xs text-muted-foreground">Вид приказа</legend>
          <div className="grid gap-2 sm:grid-cols-2">{ORDER_KINDS.map((kind) => <label key={kind.value} className="flex items-center gap-2 text-xs">
            <Checkbox disabled={disabled || row.saved} checked={row.kinds.includes(kind.value)} onCheckedChange={(v) => onChange({ ...row, kinds: v === true ? [...row.kinds, kind.value] : row.kinds.filter((k) => k !== kind.value) })} />{kind.label.ru}
          </label>)}</div>
        </fieldset>
        <fieldset className="space-y-2"><legend className="mb-2 text-xs text-muted-foreground">Операции</legend>
          <div className="flex flex-wrap gap-3">{OPERATIONS.map((op) => <label key={op.value} className="flex items-center gap-2 text-xs">
            <Checkbox disabled={disabled || row.saved} checked={row.operations.includes(op.value)} onCheckedChange={(v) => onChange({ ...row, operations: v === true ? [...row.operations, op.value] : row.operations.filter((k) => k !== op.value) })} />{op.label.ru}
          </label>)}</div>
        </fieldset>
        <div className="grid gap-3 sm:grid-cols-2">
          {listFields.map(([key, label]) => <label key={key} className="space-y-1 text-xs text-muted-foreground">
            <span>{label}</span><Textarea aria-label={`${label} приказа ${index + 1}`} rows={2} value={row[key].join("\n")} disabled={disabled || row.saved} onChange={(e) => onChange({ ...row, [key]: e.target.value.split("\n") })} />
          </label>)}
        </div>
        <label className="block space-y-1 text-xs text-muted-foreground"><span>Полный текст</span>
          <Textarea aria-label={`Полный текст приказа ${index + 1}`} rows={8} value={row.full_text} disabled={disabled || row.saved} onChange={(e) => onChange({ ...row, full_text: e.target.value })} />
        </label>
        <Button variant="outline" size="sm" disabled={disabled || row.saved} onClick={() => onChange({ ...row, selected: false })}>Исключить из импорта</Button>
      </div>
    </details>
  );
}
