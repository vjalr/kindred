import { useEffect, useMemo, useRef, useState } from "react";
import { X, Pause, Play, SkipForward, Check } from "lucide-react";
import { exById } from "@/lib/workouts";
import { TimerRing } from "@/components/game/TimerRing";
import { amountLabel } from "./RoutineDetail";
import { WorkoutDone } from "./WorkoutDone";
import { StickFigure } from "./StickFigure";

const buildSteps = (r) => {
  const steps = [];
  for (let round = 1; round <= r.rounds; round++) {
    r.items.forEach(([id, n], i) => {
      steps.push({ ex: exById[id], n, round });
      const last = round === r.rounds && i === r.items.length - 1;
      if (!last && r.rest) steps.push({ rest: true, n: r.rest, next: exById[r.items[(i + 1) % r.items.length][0]] });
    });
  }
  return steps;
};

export const RoutinePlayer = ({ routine, onExit }) => {
  const steps = useMemo(() => buildSteps(routine), [routine]);
  const [idx, setIdx] = useState(0);
  const isTimed = (s) => s && (s.rest || s.ex.unit === "sec");
  const [left, setLeft] = useState(isTimed(steps[0]) ? steps[0].n : null);
  const [running, setRunning] = useState(false);
  const startedAt = useRef(null);
  const step = steps[idx];
  const timed = isTimed(step);

  const next = () => {
    if (navigator.vibrate) navigator.vibrate(150);
    const s = steps[idx + 1];
    setLeft(isTimed(s) ? s.n : null);
    setIdx(idx + 1);
  };

  useEffect(() => {
    if (!running || !timed || left === null) return;
    if (left <= 0) { next(); return; }
    const t = setTimeout(() => setLeft((l) => l - 1), 1000);
    return () => clearTimeout(t);
  }, [running, left, timed]); // eslint-disable-line react-hooks/exhaustive-deps

  const activeMs = useRef(0);
  const begin = () => { startedAt.current = Date.now(); setRunning(true); };
  const pause = () => { activeMs.current += Date.now() - startedAt.current; setRunning(false); };

  if (!step) {
    const total = activeMs.current + (running && startedAt.current ? Date.now() - startedAt.current : 0);
    return <WorkoutDone routine={routine} minutes={Math.max(1, Math.round(total / 60000))} onExit={onExit} />;
  }

  const progress = Math.round((idx / steps.length) * 100);
  return (
    <div className="space-y-5 pt-4" data-testid="routine-player">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm text-[var(--muted)]">{routine.name}</p>
          <p className="font-display font-bold" data-testid="player-round">{step.rest ? "Rest" : `Round ${step.round} of ${routine.rounds}`}</p>
        </div>
        <button data-testid="exit-routine-button" onClick={onExit} className="press w-12 h-12 rounded-2xl bg-[var(--card)] border border-[var(--line)] grid place-items-center" aria-label="Stop workout"><X className="w-5 h-5" /></button>
      </div>
      <div className="h-2 rounded-full bg-[var(--soft)] overflow-hidden"><div className="h-full bg-[var(--terra)]" style={{ width: `${progress}%`, transition: "width 300ms ease" }} /></div>

      <div className={`rounded-3xl p-5 shadow-md ${step.rest ? "bg-[var(--water-soft)]" : "bg-[var(--card)] border border-[var(--line)]"}`}>
        <p className="font-display text-3xl font-extrabold text-center" data-testid="player-exercise">{step.rest ? "Breathe & rest" : step.ex.name}</p>
        {step.rest && <p className="mt-1 text-center text-[var(--muted)]">Next up: <b>{step.next.name}</b></p>}
        <div className="my-4 flex items-center justify-center gap-4">
          <span className="rounded-2xl bg-[var(--soft)]"><StickFigure poses={step.rest ? step.next.poses : step.ex.poses} size={step.rest ? 110 : 132} /></span>
          {timed ? <TimerRing left={left ?? step.n} total={step.n} /> : <p className="font-display text-5xl font-extrabold text-[var(--terra)]" data-testid="player-reps">{amountLabel(step.ex, step.n)}</p>}
        </div>
        {!step.rest && (
          <ol className="space-y-1.5 text-sm" data-testid="player-steps">
            {step.ex.steps.map((s, i) => (
              <li key={i} className="flex gap-2"><span className="shrink-0 w-5 h-5 rounded-full bg-[var(--inkbg)] text-white text-[11px] font-bold grid place-items-center mt-0.5">{i + 1}</span>{s}</li>
            ))}
            {step.ex.tip && <li className="text-xs text-[var(--muted)] pt-1">Tip: {step.ex.tip}</li>}
          </ol>
        )}
      </div>

      {!running ? (
        <button data-testid="player-start-button" onClick={begin} className="press w-full h-16 rounded-2xl bg-[var(--terra)] text-white font-display text-xl font-bold flex items-center justify-center gap-2 shadow-lg"><Play className="w-6 h-6 fill-white" /> {startedAt.current ? "Resume" : "Go!"}</button>
      ) : (
        <div className="grid grid-cols-2 gap-3">
          <button data-testid="player-pause-button" onClick={pause} className="press h-16 rounded-2xl bg-[var(--card)] border-2 border-[var(--line)] font-display text-lg font-bold flex items-center justify-center gap-2"><Pause className="w-5 h-5" /> Pause</button>
          <button data-testid="player-next-button" onClick={next} className="press h-16 rounded-2xl bg-[var(--sage)] text-white font-display text-lg font-bold flex items-center justify-center gap-2 shadow-md">
            {timed ? <><SkipForward className="w-5 h-5" /> Skip</> : <><Check className="w-6 h-6" strokeWidth={3} /> Done</>}
          </button>
        </div>
      )}
      <p className="text-center text-sm text-[var(--muted)]" data-testid="player-step-count">Step {idx + 1} of {steps.length}</p>
    </div>
  );
};
