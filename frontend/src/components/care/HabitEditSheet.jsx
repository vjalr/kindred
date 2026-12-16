import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Segmented } from "@/components/game/Segmented";
import { useCouple } from "@/lib/CoupleContext";
import { api, errMsg } from "@/lib/api";

const UNITS = ["mins", "hours", "glasses", "kcal", "pages", "steps", "tablets", "km"];
const blank = { name: "", type: "amount", unit: "mins", goal: 10, step: 5, mode: "min" };
const inputCls = "w-full h-14 rounded-2xl bg-[var(--card)] border-2 border-[var(--line)] px-4 text-lg font-semibold outline-none focus:border-[var(--terra)]";

// habit === null → closed, {} → new, habit object → edit
export const HabitEditSheet = ({ person, habit, onClose }) => {
  const { base, mutate } = useCouple();
  const [f, setF] = useState(blank);
  const isNew = habit && !habit.id;
  useEffect(() => { if (habit) setF({ ...blank, ...(habit.id ? habit : {}), type: habit.type || "amount" }); }, [habit]);
  const set = (k) => (v) => setF((x) => ({ ...x, [k]: v }));

  const save = async () => {
    const body = { ...f, name: f.name.trim(), goal: Number(f.goal), step: Number(f.step) };
    if (body.type === "amount" && (!(body.goal > 0) || !(body.step > 0))) return toast.error("Goal and step must be more than 0");
    try {
      await mutate(() => (isNew ? api.post(`${base}/habits/${person}`, body) : api.put(`${base}/habits/${person}/${habit.id}`, body)));
      toast.success(isNew ? "Habit added" : "Habit updated");
      onClose();
    } catch (e) { toast.error(errMsg(e)); }
  };

  return (
    <Sheet open={!!habit} onOpenChange={(o) => !o && onClose()}>
      <SheetContent side="bottom" className="rounded-t-3xl bg-[var(--sand)] max-h-[92vh] overflow-y-auto" data-testid="habit-edit-sheet">
        <SheetHeader><SheetTitle className="font-display text-2xl text-left">{isNew ? "New habit" : "Edit habit"}</SheetTitle></SheetHeader>
        <div className="max-w-md mx-auto mt-4 space-y-4">
          <input data-testid="habit-name-input" className={inputCls} value={f.name} maxLength={40} onChange={(e) => set("name")(e.target.value)} placeholder="e.g. Vitamin D tablet, Walk, Meditation" />
          <Segmented testid="habit-type" value={f.type} onChange={set("type")} options={[{ value: "check", label: "Tick box" }, { value: "amount", label: "Amount + goal" }]} />
          {f.type === "amount" && (
            <>
              <div className="flex flex-wrap gap-2">
                {UNITS.map((u) => (
                  <button key={u} data-testid={`habit-unit-${u}`} onClick={() => set("unit")(u)} className={`press rounded-full px-4 py-2 font-semibold border-2 ${f.unit === u ? "bg-[var(--inkbg)] text-white border-[var(--inkbg)]" : "bg-[var(--card)] border-[var(--line)]"}`}>{u}</button>
                ))}
              </div>
              <input data-testid="habit-unit-input" className={inputCls} value={f.unit} maxLength={12} onChange={(e) => set("unit")(e.target.value)} placeholder="Unit" />
              <div className="grid grid-cols-2 gap-3">
                <label className="text-sm font-semibold text-[var(--muted)]">Daily goal
                  <input data-testid="habit-goal-input" type="number" inputMode="decimal" className={`${inputCls} mt-1`} value={f.goal} onChange={(e) => set("goal")(e.target.value)} />
                </label>
                <label className="text-sm font-semibold text-[var(--muted)]">+/- step
                  <input data-testid="habit-step-input" type="number" inputMode="decimal" className={`${inputCls} mt-1`} value={f.step} onChange={(e) => set("step")(e.target.value)} />
                </label>
              </div>
              <Segmented testid="habit-mode" value={f.mode} onChange={set("mode")} options={[{ value: "min", label: "Reach at least" }, { value: "max", label: "Stay under" }]} />
            </>
          )}
          <button data-testid="habit-save-button" disabled={!f.name.trim()} onClick={save} className="press w-full h-14 rounded-2xl bg-[var(--terra)] text-white font-display text-lg font-bold disabled:opacity-40">{isNew ? "Add habit" : "Save changes"}</button>
        </div>
      </SheetContent>
    </Sheet>
  );
};
