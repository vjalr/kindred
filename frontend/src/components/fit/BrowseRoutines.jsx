import { ArrowLeft, Star } from "lucide-react";
import { useFavourites } from "./Favourites";
import { GOALS, LEVELS, LENGTHS, ROUTINES, FOCUS_NAMES } from "@/lib/workouts";
import { RoutineCard } from "./RoutineList";

const Chips = ({ testid, value, options, onChange }) => (
  <div className="flex gap-2 overflow-x-auto pb-1 -mx-1 px-1">
    {options.map((o) => (
      <button key={o.value} data-testid={`${testid}-${String(o.value).toLowerCase().replace(/[^a-z0-9]+/g, "-")}`} onClick={() => onChange(o.value)}
        className={`press shrink-0 rounded-full px-4 h-10 font-semibold text-sm border-2 ${value === o.value ? "bg-[var(--inkbg)] text-white border-[var(--inkbg)]" : "bg-[var(--card)] border-[var(--line)]"}`}>{o.label}</button>
    ))}
  </div>
);

export const BrowseRoutines = ({ filters, setFilters, onOpen, onBack }) => {
  const { goal, level, len, focus, shown } = filters;
  const set = (k) => (v) => setFilters((f) => ({ ...f, [k]: v, shown: 12 }));
  const setGoal = (g) => setFilters((f) => ({ ...f, goal: g, focus: "all", shown: 12 }));
  const setShown = (n) => setFilters((f) => ({ ...f, shown: n }));

  const { mine } = useFavourites();
  const starred = filters.starred;
  const list = ROUTINES.filter((r) => (starred ? mine.includes(r.id) : r.goal === goal) && (level === "all" || r.level === level)
    && (len === "all" || (r.minutes ?? 0) === len) && (starred || focus === "all" || r.focus === focus))
    .sort((a, b) => mine.includes(b.id) - mine.includes(a.id));

  return (
    <div className="space-y-4 pt-4" data-testid="browse-routines">
      <button data-testid="browse-back-button" onClick={onBack} className="press flex items-center gap-2 font-semibold h-11 px-4 rounded-xl bg-[var(--card)] border border-[var(--line)]"><ArrowLeft className="w-4 h-4" /> Back</button>
      <h1 className="text-4xl font-extrabold tracking-tight">All workouts</h1>
      <p className="text-[var(--muted)]">{ROUTINES.length} home workouts. Your starred ones show first.</p>
      <button data-testid="browse-starred-toggle" aria-pressed={!!starred} onClick={() => set("starred")(!starred)}
        className={`press flex items-center gap-2 rounded-full px-4 h-10 font-semibold text-sm border-2 ${starred ? "bg-[var(--warn-bg)] border-[var(--gold)] text-[var(--warn-text)]" : "bg-[var(--card)] border-[var(--line)]"}`}>
        <Star className={`w-4 h-4 ${starred ? "fill-[var(--gold)] text-[var(--gold)]" : ""}`} /> Starred only ({mine.length})
      </button>
      {!starred && <Chips testid="browse-goal" value={goal} onChange={setGoal} options={GOALS.map((g) => ({ value: g.id, label: g.label }))} />}
      {!starred && <Chips testid="browse-focus" value={focus} onChange={set("focus")} options={[{ value: "all", label: "Any focus" }, ...FOCUS_NAMES[goal].map((f) => ({ value: f, label: f }))]} />}
      <Chips testid="browse-level" value={level} onChange={set("level")} options={[{ value: "all", label: "Any level" }, ...LEVELS.map((l) => ({ value: l.id, label: l.label }))]} />
      <Chips testid="browse-length" value={len} onChange={set("len")} options={[{ value: "all", label: "Any length" }, ...LENGTHS.map((m) => ({ value: m, label: `${m} min` }))]} />
      <p className="text-sm text-[var(--muted)]" data-testid="browse-count">{list.length} workouts</p>
      <div className="space-y-3">{list.slice(0, shown).map((r) => <RoutineCard key={r.id} r={r} onOpen={onOpen} />)}</div>
      {shown < list.length && (
        <button data-testid="browse-show-more" onClick={() => setShown(shown + 12)} className="press w-full h-12 rounded-2xl bg-[var(--card)] border-2 border-[var(--line)] font-semibold">Show more ({list.length - shown} left)</button>
      )}
    </div>
  );
};
