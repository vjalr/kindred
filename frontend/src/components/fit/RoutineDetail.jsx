import { useState } from "react";
import { ArrowLeft, Play, ChevronDown } from "lucide-react";
import { exById, LEVELS, GOALS, routineMinutes } from "@/lib/workouts";
import { StickFigure } from "./StickFigure";
import { HowTo } from "./HowTo";
import { StarButton } from "./Favourites";

export const amountLabel = (ex, n) => (ex.unit === "sec" ? `${n} sec` : `× ${n}`);

const Step = ({ ex, n, i }) => {
  const [open, setOpen] = useState(false);
  return (
    <li className="rounded-2xl bg-[var(--card)] border border-[var(--line)]" data-testid={`routine-step-${i}`}>
      <button data-testid={`routine-step-toggle-${i}`} onClick={() => setOpen(!open)} className="press w-full flex items-center gap-3 p-3 text-left">
        <span className="shrink-0 rounded-xl bg-[var(--soft)]"><StickFigure poses={ex.poses} size={52} animate={false} /></span>
        <span className="flex-1 min-w-0">
          <span className="block font-display font-bold">{i + 1}. {ex.name}</span>
          <span className="block text-xs text-[var(--muted)]">{open ? "Tap to hide" : "Tap to see how"}</span>
        </span>
        <span className="shrink-0 rounded-full bg-[var(--soft)] px-3 py-1 text-sm font-bold">{amountLabel(ex, n)}</span>
        <ChevronDown className={`w-4 h-4 shrink-0 ${open ? "rotate-180" : ""}`} style={{ transition: "transform 200ms ease" }} />
      </button>
      {open && <div className="px-3 pb-4"><HowTo ex={ex} size={110} testid={`routine-step-howto-${i}`} /></div>}
    </li>
  );
};

export const RoutineDetail = ({ routine: r, onBack, onStart }) => (
  <div className="space-y-5 pt-4" data-testid="routine-detail">
    <div className="flex items-center justify-between">
      <button data-testid="routine-back-button" onClick={onBack} className="press flex items-center gap-2 font-semibold h-11 px-4 rounded-xl bg-[var(--card)] border border-[var(--line)]"><ArrowLeft className="w-4 h-4" /> Back</button>
      {!r.program && <span className="rounded-xl bg-[var(--card)] border border-[var(--line)]"><StarButton routineId={r.id} /></span>}
    </div>
    <div>
      <p className="text-sm font-semibold text-[var(--muted)]">{GOALS.find((g) => g.id === r.goal).label} · {LEVELS[r.level - 1].label}</p>
      <h1 className="text-3xl font-extrabold tracking-tight" data-testid="routine-title">{r.name}</h1>
      <p className="mt-2 text-[var(--muted)]">{r.about} About {routineMinutes(r)} minutes{r.rounds > 1 ? `, ${r.rounds} rounds` : ""}{r.rest ? `, ${r.rest}s rest between moves` : ""}.</p>
    </div>
    <ol className="space-y-2">
      {r.items.map(([id, n], i) => <Step key={id + i} ex={exById[id]} n={n} i={i} />)}
    </ol>
    <button data-testid="start-routine-button" onClick={onStart} className="press sticky bottom-28 w-full h-16 rounded-2xl bg-[var(--terra)] text-white font-display text-xl font-bold flex items-center justify-center gap-2 shadow-lg">
      <Play className="w-6 h-6 fill-white" /> Start workout
    </button>
  </div>
);
