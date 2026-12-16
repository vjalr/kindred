import { todayStr } from "@/lib/api";

const WEEK = ["M", "T", "W", "T", "F", "S", "S"];
const p2 = (n) => String(n).padStart(2, "0");

export const MonthGrid = ({ month, days, workouts, selected, onSelect }) => {
  const [y, m] = month.split("-").map(Number);
  const first = new Date(y, m - 1, 1);
  const count = new Date(y, m, 0).getDate();
  const lead = (first.getDay() + 6) % 7;
  const today = todayStr();
  const workoutDays = new Set(workouts.map((w) => w.date));
  const cells = [...Array(lead).fill(null), ...Array.from({ length: count }, (_, i) => `${month}-${p2(i + 1)}`)];

  return (
    <div data-testid="history-calendar">
      <div className="grid grid-cols-7 gap-1.5 mb-1.5">
        {WEEK.map((d, i) => <span key={i} className="text-center text-xs font-bold text-[var(--muted)]">{d}</span>)}
      </div>
      <div className="grid grid-cols-7 gap-1.5">
        {cells.map((d, i) => {
          if (!d) return <span key={`e${i}`} />;
          const info = days[d];
          const future = d > today;
          const ratio = info && info.total ? info.done / info.total : 0;
          const bg = info?.qualifies ? "var(--sage)" : ratio > 0 ? "var(--some)" : "var(--card)";
          return (
            <button key={d} data-testid={`history-day-${d}`} disabled={future} onClick={() => onSelect(d)}
              className={`press relative aspect-square rounded-xl text-sm font-bold grid place-items-center border-2 disabled:opacity-30 ${selected === d ? "border-[var(--inkbg)]" : d === today ? "border-[var(--terra)]" : "border-transparent"}`}
              style={{ background: bg, color: info?.qualifies ? "white" : "var(--ink)" }}>
              {Number(d.slice(-2))}
              {workoutDays.has(d) && <span className="absolute bottom-1 w-1.5 h-1.5 rounded-full" style={{ background: info?.qualifies ? "white" : "var(--terra)" }} />}
            </button>
          );
        })}
      </div>
      <div className="flex flex-wrap gap-x-4 gap-y-1 mt-3 text-xs text-[var(--muted)]">
        <span className="flex items-center gap-1"><i className="w-3 h-3 rounded bg-[var(--sage)]" /> Streak day (half+ done)</span>
        <span className="flex items-center gap-1"><i className="w-3 h-3 rounded bg-[var(--some)]" /> Some done</span>
        <span className="flex items-center gap-1"><i className="w-1.5 h-1.5 rounded-full bg-[var(--terra)]" /> Workout</span>
      </div>
    </div>
  );
};
