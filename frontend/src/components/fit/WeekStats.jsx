import { Dumbbell, Route } from "lucide-react";
import { useCouple } from "@/lib/CoupleContext";
import { fmt } from "@/lib/api";
import { colorOf, othersOf } from "@/lib/people";

export const WeekStats = () => {
  const { state, me } = useCouple();
  const people = [me, ...othersOf(state, me)];
  const many = people.length > 2;
  return (
    <section className={many ? "flex gap-3 overflow-x-auto no-scrollbar -mx-5 px-5 pb-1 rise" : "grid grid-cols-2 gap-3 rise"} data-testid="week-stats">
      {people.map((p) => {
        const w = state.week_workouts[p] || { count: 0, minutes: 0, km: 0 };
        const mine = p === me;
        return (
          <div key={p} className={`rounded-3xl p-4 ${many ? "shrink-0 w-[160px]" : ""} ${mine ? "bg-[var(--inkbg)] text-white" : "bg-[var(--card)] border border-[var(--line)]"}`}>
            <p className={`text-xs font-semibold uppercase tracking-wider truncate flex items-center gap-1.5 ${mine ? "text-white/60" : "text-[var(--muted)]"}`}>
              <span className="w-2 h-2 rounded-full shrink-0" style={{ background: colorOf(state, p) }} />{state.names[p]} · 7 days
            </p>
            <p className="mt-2 flex items-end gap-2">
              <span className="font-display text-4xl font-extrabold" data-testid={`week-count-${p}`}>{w.count}</span>
              <span className="pb-1 text-sm">workout{w.count === 1 ? "" : "s"}</span>
            </p>
            <p className={`flex flex-wrap items-center gap-x-3 gap-y-0.5 text-sm ${mine ? "text-white/70" : "text-[var(--muted)]"}`}>
              <span className="flex items-center gap-1 whitespace-nowrap" data-testid={`week-minutes-${p}`}><Dumbbell className="w-4 h-4" /> {w.minutes} min</span>
              {w.km > 0 && <span className="flex items-center gap-1 whitespace-nowrap" data-testid={`week-km-${p}`}><Route className="w-4 h-4" /> {fmt(w.km)} km</span>}
            </p>
          </div>
        );
      })}
    </section>
  );
};
