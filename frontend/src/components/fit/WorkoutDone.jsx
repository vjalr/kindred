import { useEffect, useState } from "react";
import { PartyPopper, Check } from "lucide-react";
import { toast } from "sonner";
import { useCouple } from "@/lib/CoupleContext";
import { api, errMsg, todayStr } from "@/lib/api";
import { colorOf, memberIds } from "@/lib/people";
import { celebrate } from "@/lib/fx";

// Shown when a routine (or a program day) finishes.
export const WorkoutDone = ({ routine, minutes, onExit, extra = {} }) => {
  const { state, me, base, mutate } = useCouple();
  const [mins, setMins] = useState(minutes);
  const [busy, setBusy] = useState(false);
  const everyone = memberIds(state);
  const [who, setWho] = useState([me]);
  const program = routine.program; // { person, day } when this is a 30-day program day

  useEffect(() => { celebrate(); }, []);

  const toggle = (p) => setWho((w) => (w.includes(p) ? (w.length > 1 ? w.filter((x) => x !== p) : w) : [...w, p]));

  const log = async (persons) => {
    setBusy(true);
    try {
      const { data } = await mutate(() => api.post(`${base}/workouts`, {
        persons, date: todayStr(), routine_id: routine.id.slice(0, 40), title: routine.name.slice(0, 80),
        minutes: Math.max(1, Number(mins) || 1), ...extra,
      }));
      if (program) await mutate(() => api.post(`${base}/programs/${program.person}/day`, { day: program.day }));
      const added = data.counted.filter((c) => c.added);
      toast.success(added.length ? `Workout logged · +${added[0].added} min added to exercise` : "Workout logged");
      onExit(true);
    } catch (e) { toast.error(errMsg(e)); setBusy(false); }
  };

  return (
    <div className="pt-10 space-y-6 text-center rise" data-testid="workout-done">
      <div className="pop w-20 h-20 mx-auto rounded-3xl bg-[var(--sage)] grid place-items-center shadow-lg"><PartyPopper className="w-10 h-10 text-white" /></div>
      <h1 className="text-4xl font-extrabold tracking-tight">{program ? `Day ${program.day} done!` : "Workout done!"}</h1>
      <p className="text-[var(--muted)]">{routine.name}. Lovely work.</p>
      <label className="block text-left text-sm font-semibold text-[var(--muted)]">Minutes (also added to today's walk / exercise habit — you can undo it later)
        <input data-testid="workout-minutes-input" type="number" inputMode="numeric" value={mins} onChange={(e) => setMins(e.target.value)}
          className="mt-1 w-full h-14 rounded-2xl bg-[var(--card)] border-2 border-[var(--line)] px-4 text-lg font-semibold outline-none focus:border-[var(--terra)]" />
      </label>
      {everyone.length > 2 && !program && (
        <div className="text-left">
          <p className="text-sm font-semibold text-[var(--muted)] mb-2">Who did it?</p>
          <div className="flex flex-wrap gap-2" data-testid="workout-who">
            {everyone.map((p) => {
              const on = who.includes(p);
              return (
                <button key={p} data-testid={`workout-who-${p}`} onClick={() => toggle(p)}
                  className={`press h-11 rounded-full px-4 font-semibold border-2 flex items-center gap-2 ${on ? "bg-[var(--inkbg)] text-white border-[var(--inkbg)]" : "bg-[var(--card)] border-[var(--line)]"}`}>
                  <span className="w-4 h-4 rounded-full grid place-items-center" style={{ background: colorOf(state, p) }}>{on && <Check className="w-3 h-3 text-white" strokeWidth={4} />}</span>
                  {state.names[p]}
                </button>
              );
            })}
          </div>
        </div>
      )}
      <div className="grid gap-3">
        {everyone.length > 2 && !program ? (
          <button data-testid="log-workout-selected" disabled={busy} onClick={() => log(who)} className="press h-14 rounded-2xl bg-[var(--terra)] text-white font-display text-lg font-bold">
            Log for {who.length === everyone.length ? "everyone" : who.map((p) => state.names[p]).join(", ")}
          </button>
        ) : (
          <>
            <button data-testid="log-workout-me" disabled={busy} onClick={() => log([program ? program.person : me])} className="press h-14 rounded-2xl bg-[var(--terra)] text-white font-display text-lg font-bold">Log for {state.names[program ? program.person : me]}</button>
            {!program && everyone.length === 2 && <button data-testid="log-workout-both" disabled={busy} onClick={() => log(everyone)} className="press h-14 rounded-2xl bg-[var(--inkbg)] text-white font-display text-lg font-bold">We did it together</button>}
          </>
        )}
        {program ? (
          <button data-testid="skip-log-workout" disabled={busy} onClick={() => mutate(() => api.post(`${base}/programs/${program.person}/day`, { day: program.day })).then(() => onExit(true)).catch((e) => toast.error(errMsg(e)))} className="press h-12 rounded-2xl font-semibold text-[var(--muted)]">Mark day done, don't log</button>
        ) : (
          <button data-testid="skip-log-workout" onClick={() => onExit(false)} className="press h-12 rounded-2xl font-semibold text-[var(--muted)]">Don't log</button>
        )}
      </div>
    </div>
  );
};
