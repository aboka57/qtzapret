import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

type Props = {
  number: string;
  onConfirm: () => void;
  onCancel: () => void;
};

/** Двойное подтверждение удаления: нужно ввести номер приказа. */
export function DeleteOrderDialog({ number, onConfirm, onCancel }: Props) {
  const [typed, setTyped] = useState("");
  const matches = typed.trim() === number;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 p-4" onClick={onCancel}>
      <div
        className="glass-strong w-full max-w-md rounded-xl border border-ban/40 p-5 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 className="text-base font-semibold text-foreground">Удалить приказ № {number}?</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          Действие необратимо. Для подтверждения введите номер приказа:{" "}
          <span className="font-mono font-bold text-foreground">{number}</span>
        </p>
        <Input
          autoFocus
          value={typed}
          onChange={(e) => setTyped(e.target.value)}
          placeholder={number}
          className="mt-3 font-mono"
          onKeyDown={(e) => {
            if (e.key === "Enter" && matches) onConfirm();
            if (e.key === "Escape") onCancel();
          }}
        />
        <div className="mt-4 flex justify-end gap-2">
          <Button variant="outline" onClick={onCancel}>
            Отмена
          </Button>
          <Button variant="destructive" disabled={!matches} onClick={onConfirm}>
            Удалить навсегда
          </Button>
        </div>
      </div>
    </div>
  );
}
