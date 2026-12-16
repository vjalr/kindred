import { useState } from "react";
import { Plus } from "lucide-react";
import { toast } from "sonner";
import { useCouple } from "@/lib/CoupleContext";
import { api, errMsg, habitDone, todayStr } from "@/lib/api";
import { AmountHabit } from "./AmountHabit";
import { HabitRow } from "./HabitRow";
import { LogSheet } from "./LogSheet";
import { HabitEditSheet } from "./HabitEditSheet";

export const HabitList = ({ person, date = todayStr(), values, readOnly, editing, onChanged }) => {
  const { state, base, mutate } = useCouple();
  const [logHabit, setLogHabit] = useState(null);
  const [editHabit, setEditHabit] = useState(null);
  const habits = state.habits[person] || [];
  const isToday = date === todayStr();

  const setValue = (habitId, value) =>
    mutate(() => api.post(`${base}/log`, { person, date, habit_id: habitId, value: Math.round(value * 100) / 100 }), isToday ? (s) => {
      s.today[person] = { ...s.today[person], [habitId]: value };
      return s;
    } : null).then(() => onChanged?.()).catch((e) => toast.error(errMsg(e)));

  const remove = (habitId) =>
    mutate(() => api.delete(`${base}/habits/${person}/${habitId}`), (s) => {
      s.habits[person] = s.habits[person].filter((h) => h.id !== habitId);
      return s;
    }).catch((e) => toast.error(errMsg(e)));

  return (
    <div className="space-y-3" data-testid={`habit-list-${person}`}>
      {habits.length === 0 && <p className="text-[var(--muted)] text-center py-6" data-testid="no-habits">No habits yet.</p>}
      {habits.map((h) =>
        h.type === "amount" ? (
          <AmountHabit key={h.id} habit={h} value={values?.[h.id] || 0} readOnly={readOnly} editing={editing}
            onChange={(v) => setValue(h.id, v)} onOpenLog={() => setLogHabit(h)} onEdit={() => setEditHabit(h)} onDelete={() => remove(h.id)} />
        ) : (
          <HabitRow key={h.id} habit={h} done={habitDone(h, values)} readOnly={readOnly} editing={editing}
            onToggle={() => setValue(h.id, values?.[h.id] ? 0 : 1)} onEdit={() => setEditHabit(h)} onDelete={() => remove(h.id)} />
        )
      )}
      {!readOnly && isToday && (
        <button data-testid="add-custom-habit-button" onClick={() => setEditHabit({})}
          className="press w-full h-14 rounded-2xl border-2 border-dashed border-[var(--line)] bg-[var(--card-60)] font-semibold text-[var(--muted)] flex items-center justify-center gap-2 hover:bg-[var(--card)]">
          <Plus className="w-5 h-5" /> Add a habit (e.g. Vitamin D tablet)
        </button>
      )}
      <LogSheet habit={logHabit} value={logHabit ? values?.[logHabit.id] || 0 : 0} onClose={() => setLogHabit(null)}
        onSave={(v) => { setValue(logHabit.id, v); setLogHabit(null); }} />
      <HabitEditSheet person={person} habit={editHabit} onClose={() => setEditHabit(null)} />
    </div>
  );
};
