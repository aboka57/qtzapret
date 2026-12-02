import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { columnFields, detectColumns, type ImportTable } from "@/lib/import-local";

export function ImportTableMapping({ tables, disabled, onChange, onApply }: {
  tables: ImportTable[]; disabled: boolean; onChange: (tables: ImportTable[]) => void; onApply: () => void;
}) {
  return <section className="space-y-4 border-b border-border pb-6">
    <h2 className="font-semibold">Колонки документа</h2>
    {tables.map((table, ti) => <details key={ti} open className="space-y-3">
      <summary className="cursor-pointer break-words text-sm text-primary">{table.name} · Строк: {Math.max(0, table.grid.length - table.headerRow - 1)}</summary>
      <label className="flex items-center gap-3 text-xs text-muted-foreground">Строка заголовков
        <Input className="w-20" type="number" min={1} max={table.grid.length} value={table.headerRow + 1} disabled={disabled}
          aria-label={`Строка заголовков ${ti + 1}`} onChange={(e) => {
            const index = Number(e.target.value) - 1;
            if (!Number.isInteger(index) || index < 0 || index >= table.grid.length) return;
            onChange(tables.map((t, i) => i === ti ? { ...t, headerRow: index, mapping: detectColumns(t.grid[index] ?? []) } : t));
          }} />
      </label>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {(table.grid[table.headerRow] ?? []).map((header, ci) => <label key={ci} className="min-w-0 space-y-1 text-xs text-muted-foreground">
          <span className="block break-words">{ci + 1}. {header || "Без заголовка"}</span>
          <Select disabled={disabled} value={table.mapping[ci] ?? "ignore"} onValueChange={(value) => {
            const field = columnFields.find(([key]) => key === value)?.[0] ?? "ignore";
            onChange(tables.map((t, i) => i === ti ? { ...t, mapping: t.mapping.map((v, j) => j === ci ? field : v) } : t));
          }}>
            <SelectTrigger className="w-full" aria-label={`Поле колонки ${ci + 1} таблицы ${ti + 1}`}><SelectValue /></SelectTrigger>
            <SelectContent><SelectItem value="ignore">Не выделять в поле</SelectItem>
              {columnFields.map(([key, label]) => <SelectItem key={key} value={key}>{label}</SelectItem>)}
            </SelectContent>
          </Select>
          <span className="block max-h-12 overflow-hidden break-words">{table.grid[table.headerRow + 1]?.[ci] || "—"}</span>
        </label>)}
      </div>
    </details>)}
    <Button variant="outline" disabled={disabled} onClick={onApply}>Применить колонки</Button>
  </section>;
}