import { useState } from "react";
import { CalendarCheck, ChevronRight, Play, X, Moon, Check } from "lucide-react";
import { toast } from "sonner";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { useCouple } from "@/lib/CoupleContext";
import { api, errMsg } from "@/lib/api";
import { PROGRAMS, programById, programDay, nextDay } from "@/lib/programs";
import { routineMinutes } from "@/lib/workouts";
import { colorOf, othersOf } from "@/lib/people";
import { buzz, celebrate } from "@/lib/fx";

const Ring = ({ pct, size = 64, color = "var(--terra)" }) => {
  const r = size / 2 - 6, c = 2 * Math.PI * r;
  return (
    <svg width={size} height={size} className="-rotate-90">
      <circle cx={size / 2} cy={size / 2} r={r} stroke="var(--soft)" strokeWidth="7" fill="none" />
      <circle cx={size / 2} cy={size / 2} r={r} stroke={color} strokeWidth="7" fill="none" strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - pct)} style={{ transition: "stroke-dashoffset 600ms ease" }} />
    </svg>
  );
};

// Active program for me: progress, today's session, the day grid.
const ActiveProgram = ({ active, onOpenDay }) => {
  const { state, me, base, mutate } = useCouple();
  const [quit, setQuit] = useState(false);
  const program = programById[active.id];
  if (!program) return null;
  const done = active.done || [];
  const next = nextDay(program, done);
  const pct = done.length / program.days;
  const today = next ? programDay(program, next, me) : null;

  const markRest = () => mutate(() => api.post(`${base}/programs/${me}/day`, { day: next }), (s) => { s.programs[me].done = [...done, next]; return s; })
    .then(() => { buzz([15, 30, 20]); toast.success(`Day ${next} done — rest well`); }).catch((e) => toast.error(errMsg(e)));
  const stop = () => mutate(() => api.delete(`${base}/programs/${me}`), (s) => { s.programs[me] = null; return s; })
    .then(() => toast.success("Program stopped")).catch((e) => toast.error(errMsg(e)));

  return (
    <div className="rounded-3xl bg-[var(--card)] border border-[var(--line)] p-5 shadow-sm space-y-4" data-testid="active-program">
      <div className="flex items-center gap-4">
        <div className="relative shrink-0">
          <Ring pct={pct} />
          <span className="absolute inset-0 grid place-items-center text-2xl">{program.emoji}</span>
        </div>
        <div className="flex-1 min-w-0">
          <p className="font-display text-lg font-bold truncate">{program.name}</p>
          <p className="text-sm text-[var(--muted)]" data-testid="program-progress">{done.length} of {program.days} {program.outdoor ? "sessions" : "days"} done</p>
        </div>
        <button data-testid="program-quit" onClick={() => setQuit(true)} className="press w-10 h-10 rounded-xl text-[var(--muted)] hover:bg-[var(--soft)] grid place-items-center" aria-label="Stop program"><X className="w-5 h-5" /></button>
      </div>

      <div className="grid gap-1.5" style={{ gridTemplateColumns: `repeat(${program.days === 24 ? 12 : 10}, 1fr)` }} data-testid="program-grid">
        {Array.from({ length: program.days }, (_, i) => i + 1).map((d) => {
          const isDone = done.includes(d);
          const isNext = d === next;
          const rest = !program.outdoor && d % 7 === 0;
          return (
            <span key={d} className={`aspect-square rounded-lg text-[11px] font-bold grid place-items-center ${isDone ? "bg-[var(--terra)] text-white" : isNext ? "border-2 border-[var(--terra)] text-[var(--terra)]" : "bg-[var(--soft)] text-[var(--muted)]"}`}>
              {isDone ? <Check className="w-3.5 h-3.5" strokeWidth={3} /> : rest ? <Moon className="w-3 h-3" /> : d}
            </span>
          );
        })}
      </div>

      {today ? (
        today.restDay ? (
          <div className="grid grid-cols-2 gap-3">
            <button data-testid="program-rest-done" onClick={markRest} className="press h-14 rounded-2xl bg-[var(--inkbg)] text-white font-display font-bold flex items-center justify-center gap-2"><Moon className="w-5 h-5" /> Rest day done</button>
            <button data-testid="program-open-day" onClick={() => onOpenDay(today)} className="press h-14 rounded-2xl bg-[var(--card)] border-2 border-[var(--line)] font-display font-bold">Light stretch</button>
          </div>
        ) : (
          <button data-testid="program-open-day" onClick={() => onOpenDay(today)} className="press w-full h-16 rounded-2xl bg-[var(--terra)] text-white font-display text-lg font-bold flex items-center justify-center gap-2 shadow-md">
            <Play className="w-5 h-5 fill-white" /> {program.outdoor ? "Session" : "Day"} {next} · ~{routineMinutes(today)} min
          </button>
        )
      ) : (
        <button data-testid="program-finished" onClick={() => { celebrate(); stop(); }} className="press w-full h-16 rounded-2xl bg-[var(--sage)] text-white font-display text-lg font-bold">🏆 Finished! Pick a new program</button>
      )}

      <AlertDialog open={quit} onOpenChange={setQuit}>
        <AlertDialogContent className="rounded-3xl">
          <AlertDialogHeader>
            <AlertDialogTitle>Stop {program.name}?</AlertDialogTitle>
            <AlertDialogDescription>Your progress ({done.length} {program.outdoor ? "sessions" : "days"}) will be cleared. Workouts you logged stay in your history.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Keep going</AlertDialogCancel>
            <AlertDialogAction data-testid="program-quit-confirm" onClick={stop}>Stop</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

export const Programs = ({ onOpenDay }) => {
  const { state, me, base, mutate } = useCouple();
  const [pick, setPick] = useState(null);
  const mine = state.programs?.[me];
  const others = othersOf(state, me).filter((p) => state.programs?.[p] && programById[state.programs[p].id]);

  const start = (program) => mutate(() => api.put(`${base}/programs/${me}`, { program_id: program.id }),
    (s) => { s.programs = { ...s.programs, [me]: { id: program.id, done: [] } }; return s; })
    .then(() => { buzz([15, 30, 20]); toast.success(`${program.name} started — day 1 is ready`); setPick(null); })
    .catch((e) => toast.error(errMsg(e)));

  return (
    <section className="space-y-3 rise" style={{ animationDelay: "90ms" }} data-testid="programs">
      <p className="flex items-center gap-2 font-display text-lg font-bold"><CalendarCheck className="w-5 h-5 text-[var(--terra)]" /> Programs</p>
      {mine && programById[mine.id] ? (
        <ActiveProgram active={mine} onOpenDay={onOpenDay} />
      ) : (
        <div className="flex gap-3 overflow-x-auto no-scrollbar -mx-5 px-5 pb-1" data-testid="program-choices">
          {PROGRAMS.map((p) => (
            <button key={p.id} data-testid={`program-${p.id}`} onClick={() => setPick(p)}
              className="press shrink-0 w-[200px] text-left rounded-3xl bg-[var(--card)] border border-[var(--line)] p-4 shadow-sm">
              <span className="text-3xl">{p.emoji}</span>
              <span className="block mt-2 font-display font-bold leading-tight">{p.name}</span>
              <span className="block mt-1 text-xs text-[var(--muted)] line-clamp-3">{p.blurb}</span>
              <span className="mt-2 inline-flex items-center gap-1 text-xs font-bold text-[var(--terra)]">{p.days} {p.outdoor ? "sessions" : "days"} <ChevronRight className="w-3.5 h-3.5" /></span>
            </button>
          ))}
        </div>
      )}
      {others.map((p) => {
        const prog = programById[state.programs[p].id];
        const n = (state.programs[p].done || []).length;
        return (
          <p key={p} className="text-sm text-[var(--muted)] flex items-center gap-2" data-testid={`program-of-${p}`}>
            <span className="w-2.5 h-2.5 rounded-full" style={{ background: colorOf(state, p) }} />
            {state.names[p]} is on <b className="text-[var(--ink)]">{prog.emoji} {prog.name}</b> · {n}/{prog.days}
          </p>
        );
      })}

      <AlertDialog open={!!pick} onOpenChange={(o) => !o && setPick(null)}>
        <AlertDialogContent className="rounded-3xl">
          {pick && (
            <>
              <AlertDialogHeader>
                <AlertDialogTitle>{pick.emoji} {pick.name}</AlertDialogTitle>
                <AlertDialogDescription>{pick.blurb} {pick.outdoor ? "Each session is a guided walk/jog with a timer." : "Every 7th day is a rest day with an optional stretch."}</AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Not now</AlertDialogCancel>
                <AlertDialogAction data-testid="program-start-confirm" onClick={() => start(pick)}>Start day 1</AlertDialogAction>
              </AlertDialogFooter>
            </>
          )}
        </AlertDialogContent>
      </AlertDialog>
    </section>
  );
};
