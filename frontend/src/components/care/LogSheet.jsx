import { useEffect, useState } from "react";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { fmt } from "@/lib/api";

export const LogSheet = ({ habit, value, onClose, onSave }) => {
  const [amount, setAmount] = useState("");
  useEffect(() => { setAmount(""); }, [habit]);
  if (!habit) return null;
  const n = parseFloat(amount);
  const valid = !isNaN(n) && n >= 0;
  const chips = [1, 2, 4, 6].map((k) => +(habit.step * k).toFixed(2));

  return (
    <Sheet open={!!habit} onOpenChange={(o) => !o && onClose()}>
      <SheetContent side="bottom" className="rounded-t-3xl bg-[var(--sand)]" data-testid="log-sheet">
        <SheetHeader><SheetTitle className="font-display text-2xl text-left">Log {habit.name.toLowerCase()}</SheetTitle></SheetHeader>
        <div className="max-w-md mx-auto mt-4 space-y-4">
          <p className="text-[var(--muted)]" data-testid="log-current">So far: <b className="text-[var(--ink)] text-lg">{fmt(value)} {habit.unit}</b> of {habit.mode === "max" ? "max " : ""}{fmt(habit.goal)}</p>
          <div className="flex flex-wrap gap-2">
            {chips.map((c) => (
              <button key={c} data-testid={`log-chip-${c}`} onClick={() => onSave(value + c)} className="press rounded-full bg-[var(--card)] border-2 border-[var(--line)] px-4 py-2.5 font-semibold">+{fmt(c)} {habit.unit}</button>
            ))}
          </div>
          <input data-testid="log-amount-input" type="number" inputMode="decimal" min="0" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder={`Amount in ${habit.unit || "units"}`}
            className="w-full h-14 rounded-2xl bg-[var(--card)] border-2 border-[var(--line)] px-4 text-lg font-semibold outline-none focus:border-[var(--terra)]" />
          <div className="grid grid-cols-2 gap-3">
            <button data-testid="log-set-total" disabled={!valid} onClick={() => onSave(n)} className="press h-14 rounded-2xl bg-[var(--card)] border-2 border-[var(--line)] font-display font-bold disabled:opacity-40">Set total</button>
            <button data-testid="log-add" disabled={!valid || n === 0} onClick={() => onSave(value + n)} className="press h-14 rounded-2xl bg-[var(--terra)] text-white font-display font-bold disabled:opacity-40">Add {valid && n ? `+${fmt(n)}` : ""}</button>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
};
