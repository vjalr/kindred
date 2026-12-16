import { useCallback, useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, Dumbbell } from "lucide-react";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { useCouple } from "@/lib/CoupleContext";
import { api, todayStr } from "@/lib/api";
import { PersonPicker } from "@/components/PersonPicker";
import { MonthGrid } from "./MonthGrid";
import { HabitList } from "./HabitList";
import { DeleteWorkoutButton, CountedChip } from "@/components/fit/RecentWorkouts";

const shiftMonth = (month, n) => {
  const [y, m] = month.split("-").map(Number);
  const d = new Date(y, m - 1 + n, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
};
const label = (month) => new Date(`${month}-01T00:00:00`).toLocaleDateString(undefined, { month: "long", year: "numeric" });

export const HistorySheet = ({ open, onOpenChange }) => {
  const { me, base } = useCouple();
  const [person, setPerson] = useState(me);
  const [month, setMonth] = useState(todayStr().slice(0, 7));
  const [selected, setSelected] = useState(todayStr());
  const [data, setData] = useState({ days: {}, workouts: [] });

  const load = useCallback(() => api.get(`${base}/history`, { params: { person, month } }).then(({ data }) => setData(data)).catch(() => {}), [base, person, month]);
  useEffect(() => { if (open) load(); }, [open, load]);

  const thisMonth = todayStr().slice(0, 7);
  const dayWorkouts = data.workouts.filter((w) => w.date === selected);
  const prettyDay = new Date(`${selected}T00:00:00`).toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "short" });

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="bottom" className="rounded-t-3xl bg-[var(--sand)] h-[94vh] overflow-y-auto" data-testid="history-sheet">
        <SheetHeader><SheetTitle className="font-display text-2xl text-left">Habit history</SheetTitle></SheetHeader>
        <div className="max-w-md mx-auto mt-4 space-y-5 pb-8">
          <PersonPicker value={person} onChange={setPerson} testid="history-person" />
          <div className="flex items-center justify-between">
            <button data-testid="history-prev-month" onClick={() => setMonth(shiftMonth(month, -1))} className="press w-11 h-11 rounded-xl bg-[var(--card)] border border-[var(--line)] grid place-items-center" aria-label="Previous month"><ChevronLeft className="w-5 h-5" /></button>
            <p className="font-display text-lg font-bold" data-testid="history-month-label">{label(month)}</p>
            <button data-testid="history-next-month" disabled={month >= thisMonth} onClick={() => setMonth(shiftMonth(month, 1))} className="press w-11 h-11 rounded-xl bg-[var(--card)] border border-[var(--line)] grid place-items-center disabled:opacity-30" aria-label="Next month"><ChevronRight className="w-5 h-5" /></button>
          </div>
          <MonthGrid month={month} days={data.days} workouts={data.workouts} selected={selected} onSelect={setSelected} />

          {selected.startsWith(month) && (
            <section className="space-y-3" data-testid="history-day-detail">
              <p className="font-display text-lg font-bold">{prettyDay}</p>
              {dayWorkouts.map((w) => (
                <div key={w.id} className="flex items-center gap-2 rounded-2xl bg-[var(--card)] border border-[var(--line)] pl-3 pr-1 py-1 text-sm font-semibold" data-testid={`history-workout-${w.id}`}>
                  <Dumbbell className="w-4 h-4 shrink-0 text-[var(--terra)]" /> <span className="flex-1">{w.title} · {w.minutes} min<br /><CountedChip workout={w} onChanged={load} /></span>
                  <DeleteWorkoutButton workout={w} onDeleted={load} />
                </div>
              ))}
              <HabitList person={person} date={selected} values={data.days[selected]?.values || {}} readOnly={person !== me} onChanged={load} />
              {person === me && selected !== todayStr() && <p className="text-xs text-[var(--muted)]">Forgot to log? You can fix past days here.</p>}
            </section>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
};
