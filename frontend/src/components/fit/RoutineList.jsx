import { useState } from "react";
import { Clock, ChevronRight, BookOpen, ListFilter, Star } from "lucide-react";
import { useCouple } from "@/lib/CoupleContext";
import { othersOf } from "@/lib/people";
import { GOALS, LEVELS, ROUTINES, recommend, routineMinutes, routineById } from "@/lib/workouts";
import { StarButton } from "./Favourites";

export const RoutineCard = ({ r, onOpen }) => (
  <div className="w-full rounded-3xl bg-[var(--card)] border border-[var(--line)] pr-2 flex items-center gap-1 shadow-sm hover:shadow-md" data-testid={`routine-card-${r.id}`}>
    <button data-testid={`routine-${r.id}`} onClick={() => onOpen(r)} className="press flex-1 min-w-0 text-left p-4 flex items-center gap-3">
      <div className="flex-1 min-w-0">
        <p className="font-display font-bold text-base">{r.name}</p>
        <p className="text-sm text-[var(--muted)] truncate">{r.about}</p>
        <p className="mt-2 flex flex-wrap gap-2 text-xs font-semibold">
          <span className="flex items-center gap-1 rounded-full bg-[var(--soft)] px-2 py-1"><Clock className="w-3 h-3" /> ~{routineMinutes(r)} min</span>
          <span className="rounded-full bg-[var(--soft)] px-2 py-1">{LEVELS[r.level - 1].label}</span>
          <span className="rounded-full bg-[var(--soft)] px-2 py-1">{r.items.length} moves × {r.rounds}</span>
        </p>
      </div>
      <ChevronRight className="w-5 h-5 text-[var(--muted)] shrink-0" />
    </button>
    <StarButton routineId={r.id} />
  </div>
);

export const RoutineList = ({ onOpen, onLibrary, onBrowse }) => {
  const { state, me } = useCouple();
  const [who, setWho] = useState(me);
  const f = state.fitness[who] || state.fitness[me];
  const favIds = state.favourites?.[who] || [];
  const favs = favIds.map((id) => routineById[id]).filter(Boolean);
  const list = recommend(f.goal, f.level).filter((r) => !favIds.includes(r.id)).slice(0, 5);

  return (
    <section className="space-y-3 rise" style={{ animationDelay: "120ms" }} data-testid="routine-list">
      <p className="font-display text-lg font-bold">Home workouts</p>
      <div className="flex gap-2 overflow-x-auto pb-1 -mx-1 px-1">
        {[me, ...othersOf(state, me)].map((p, i) => (
          <button key={p} data-testid={`routines-for-${p === me ? "mine" : i === 1 ? "partner" : p}`} onClick={() => setWho(p)}
            className={`press shrink-0 rounded-full px-4 h-10 font-semibold text-sm border-2 ${who === p ? "bg-[var(--inkbg)] text-white border-[var(--inkbg)]" : "bg-[var(--card)] border-[var(--line)]"}`}>For {state.names[p]}</button>
        ))}
        {GOALS.map((g) => (
          <button key={g.id} data-testid={`routines-goal-${g.id}`} onClick={() => onBrowse(g.id)}
            className="press shrink-0 rounded-full px-4 h-10 font-semibold text-sm border-2 bg-[var(--card)] border-[var(--line)]">{g.label}</button>
        ))}
      </div>
      {favs.length > 0 && (
        <div className="space-y-3" data-testid="favourite-routines">
          <p className="flex items-center gap-1.5 text-sm font-bold text-[var(--warn-text)]"><Star className="w-4 h-4 fill-[var(--gold)] text-[var(--gold)]" /> {who === me ? "Your" : `${state.names[who]}'s`} favourites{who !== me && <span className="font-normal text-[var(--muted)]"> · ☆ saves to yours</span>}</p>
          {favs.map((r) => <RoutineCard key={r.id} r={r} onOpen={onOpen} />)}
        </div>
      )}
      <p className="text-sm text-[var(--muted)]">Suggested today for {state.names[who]}'s goal: {GOALS.find((g) => g.id === f.goal).label}{favs.length === 0 && who === me ? " · tap ☆ to save favourites" : ""}</p>
      <div className="space-y-3">{list.map((r) => <RoutineCard key={r.id} r={r} onOpen={onOpen} />)}</div>
      <div className="grid grid-cols-2 gap-3">
        <button data-testid="browse-all-button" onClick={() => onBrowse(f.goal)} className="press h-14 rounded-2xl bg-[var(--inkbg)] text-white font-display font-bold flex items-center justify-center gap-2">
          <ListFilter className="w-5 h-5" /> All {ROUTINES.length}
        </button>
        <button data-testid="open-library-button" onClick={onLibrary} className="press h-14 rounded-2xl bg-[var(--card)] border-2 border-[var(--line)] font-display font-bold flex items-center justify-center gap-2">
          <BookOpen className="w-5 h-5 text-[var(--terra)]" /> Exercises
        </button>
      </div>
    </section>
  );
};
