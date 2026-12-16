import { Target } from "lucide-react";
import { toast } from "sonner";
import { useCouple } from "@/lib/CoupleContext";
import { api, errMsg } from "@/lib/api";
import { othersOf } from "@/lib/people";
import { GOALS, LEVELS } from "@/lib/workouts";
import { Segmented } from "@/components/game/Segmented";

export const GoalPicker = () => {
  const { state, me, base, mutate } = useCouple();
  const mine = state.fitness[me];
  const save = (patch) =>
    mutate(() => api.put(`${base}/fitness/${me}`, { ...mine, ...patch }), (s) => { s.fitness[me] = { ...mine, ...patch }; return s; })
      .catch((e) => toast.error(errMsg(e)));
  const goalLabel = (g) => GOALS.find((x) => x.id === g)?.label;

  return (
    <section className="space-y-3 rise" style={{ animationDelay: "60ms" }} data-testid="goal-picker">
      <p className="flex items-center gap-2 font-display text-lg font-bold"><Target className="w-5 h-5 text-[var(--terra)]" /> My goal</p>
      <div className="grid grid-cols-2 gap-2">
        {GOALS.map((g) => (
          <button key={g.id} data-testid={`goal-${g.id}`} onClick={() => save({ goal: g.id })}
            className={`press text-left rounded-2xl p-3 border-2 min-h-[84px] ${mine.goal === g.id ? "bg-[var(--peach-bg)] border-[var(--terra)]" : "bg-[var(--card)] border-[var(--line)]"}`}>
            <span className="block font-display font-bold">{g.label}</span>
            <span className="block text-xs text-[var(--muted)] mt-1">{g.blurb}</span>
          </button>
        ))}
      </div>
      <Segmented testid="level" value={mine.level} onChange={(level) => save({ level })} options={LEVELS.map((l) => ({ value: l.id, label: l.label }))} />
      {othersOf(state, me).map((p, i) => {
        const theirs = state.fitness[p] || { goal: "fit", level: 1 };
        return <p key={p} className="text-sm text-[var(--muted)]" data-testid={i === 0 ? "partner-goal" : `goal-of-${p}`}>{state.names[p]} is working on <b className="text-[var(--ink)]">{goalLabel(theirs.goal)}</b> · {LEVELS[theirs.level - 1].label}</p>;
      })}
    </section>
  );
};
