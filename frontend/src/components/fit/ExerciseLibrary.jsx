import { useState } from "react";
import { ArrowLeft, Search, ChevronDown } from "lucide-react";
import { AREAS, EXERCISES, GOALS, LEVELS } from "@/lib/workouts";
import { StickFigure } from "./StickFigure";
import { HowTo } from "./HowTo";

export const ExerciseLibrary = ({ onBack }) => {
  const [area, setArea] = useState("All");
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(null);
  const list = EXERCISES.filter((e) => (area === "All" || e.area === area) && e.name.toLowerCase().includes(query.toLowerCase()));

  return (
    <div className="space-y-4 pt-4" data-testid="exercise-library">
      <button data-testid="library-back-button" onClick={onBack} className="press flex items-center gap-2 font-semibold h-11 px-4 rounded-xl bg-[var(--card)] border border-[var(--line)]"><ArrowLeft className="w-4 h-4" /> Back</button>
      <h1 className="text-4xl font-extrabold tracking-tight">Exercise library</h1>
      <p className="text-[var(--muted)]">{EXERCISES.length} moves you can do at home. Tap any move to see the moving stick-figure and step-by-step how-to.</p>
      <div className="relative">
        <Search className="w-5 h-5 absolute left-4 top-1/2 -translate-y-1/2 text-[var(--muted)]" />
        <input data-testid="library-search-input" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search exercises"
          className="w-full h-12 rounded-2xl bg-[var(--card)] border border-[var(--line)] pl-12 pr-4 outline-none focus:border-[var(--terra)]" />
      </div>
      <div className="flex gap-2 overflow-x-auto pb-1 -mx-1 px-1">
        {["All", ...AREAS].map((a) => (
          <button key={a} data-testid={`library-area-${a.toLowerCase().replace(" ", "-")}`} onClick={() => setArea(a)}
            className={`press shrink-0 rounded-full px-4 h-10 font-semibold text-sm border-2 ${area === a ? "bg-[var(--inkbg)] text-white border-[var(--inkbg)]" : "bg-[var(--card)] border-[var(--line)]"}`}>{a}</button>
        ))}
      </div>
      <p className="text-sm text-[var(--muted)]" data-testid="library-count">{list.length} exercises</p>
      <ul className="space-y-2">
        {list.map((e) => (
          <li key={e.id} className="rounded-2xl bg-[var(--card)] border border-[var(--line)]">
            <button data-testid={`exercise-${e.id}`} onClick={() => setOpen(open === e.id ? null : e.id)} className="press w-full flex items-center gap-3 p-3 text-left">
              <span className="shrink-0 rounded-xl bg-[var(--soft)]"><StickFigure poses={e.poses} size={52} animate={false} /></span>
              <span className="flex-1 min-w-0">
                <span className="block font-semibold">{e.name}</span>
                <span className="block text-xs text-[var(--muted)]">{e.area} · {LEVELS[e.level - 1].label}</span>
              </span>
              <ChevronDown className={`w-5 h-5 text-[var(--muted)] ${open === e.id ? "rotate-180" : ""}`} style={{ transition: "transform 200ms ease" }} />
            </button>
            {open === e.id && (
              <div className="px-3 pb-4 space-y-3" data-testid={`exercise-detail-${e.id}`}>
                <HowTo ex={e} size={120} />
                <p className="flex flex-wrap gap-1">{e.goals.map((g) => <span key={g} className="rounded-full bg-[var(--soft)] px-2 py-0.5 text-xs font-semibold">{GOALS.find((x) => x.id === g).label}</span>)}</p>
              </div>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
};
