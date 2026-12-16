import { useCallback, useEffect, useState } from "react";
import { Dumbbell, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { useCouple } from "@/lib/CoupleContext";
import { api, errMsg, fmt } from "@/lib/api";
import { colorOf } from "@/lib/people";
import { ActivityIcon } from "./ActivityTracker";

export const CountedChip = ({ workout, onChanged }) => {
  const { base, mutate } = useCouple();
  const [busy, setBusy] = useState(false);
  if (!workout.added) return null;
  const undo = () => { setBusy(true); mutate(() => api.post(`${base}/workouts/${workout.id}/uncount`))
    .then(() => { toast.success(`Removed ${workout.added} min from ${workout.habit_name}`); onChanged?.(); })
    .catch((e) => toast.error(errMsg(e))).finally(() => setBusy(false)); };
  return (
    <span className="mt-1 inline-flex items-center gap-1 rounded-full bg-[var(--ok-bg)] text-[var(--ok-text)] pl-2 text-xs font-semibold" data-testid={`counted-chip-${workout.id}`}>
      +{workout.added} min in {workout.habit_name}
      <button data-testid={`uncount-workout-${workout.id}`} disabled={busy} onClick={undo} className="press w-7 h-7 grid place-items-center rounded-full hover:bg-[var(--card)]" aria-label="Don't count as exercise">
        <X className="w-3.5 h-3.5" />
      </button>
    </span>
  );
};

export const DeleteWorkoutButton = ({ workout, onDeleted }) => {
  const { state, base, mutate } = useCouple();
  const [open, setOpen] = useState(false);
  const remove = () => mutate(() => api.delete(`${base}/workouts/${workout.id}`))
    .then(() => { toast.success("Workout removed"); onDeleted?.(); })
    .catch((e) => toast.error(errMsg(e)));
  return (
    <>
      <button data-testid={`delete-workout-${workout.id}`} onClick={() => setOpen(true)} className="press w-10 h-10 shrink-0 rounded-xl text-red-500 hover:bg-red-50 grid place-items-center" aria-label="Delete workout">
        <Trash2 className="w-4 h-4" />
      </button>
      <AlertDialog open={open} onOpenChange={setOpen}>
        <AlertDialogContent className="rounded-3xl">
          <AlertDialogHeader>
            <AlertDialogTitle>Remove this workout?</AlertDialogTitle>
            <AlertDialogDescription>{workout.title} · {workout.minutes} min for {state.names[workout.person]} on {workout.date}.{workout.added ? ` The ${workout.added} min added to ${workout.habit_name} will be taken off too.` : ""}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel data-testid="delete-workout-cancel">Keep it</AlertDialogCancel>
            <AlertDialogAction data-testid="delete-workout-confirm" onClick={remove}>Remove</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
};

export const RecentWorkouts = () => {
  const { state, base } = useCouple();
  const [rows, setRows] = useState([]);
  const total = Object.values(state.week_workouts).reduce((s, w) => s + w.count, 0);
  const load = useCallback(() => api.get(`${base}/workouts`, { params: { limit: 10 } }).then(({ data }) => setRows(data)).catch(() => {}), [base]);
  useEffect(() => { load(); }, [load, total]);
  if (!rows.length) return null;

  return (
    <section className="space-y-2" data-testid="recent-workouts">
      <p className="font-display text-lg font-bold">Recent workouts</p>
      {rows.map((w) => (
        <div key={w.id} data-testid={`recent-workout-${w.id}`} className="flex items-center gap-3 rounded-2xl bg-[var(--card-70)] border border-[var(--line)] p-3">
          <span className="w-9 h-9 shrink-0 rounded-xl grid place-items-center" style={{ background: colorOf(state, w.person) }}>{w.kind && w.kind !== "routine" ? <ActivityIcon kind={w.kind} className="w-4 h-4 text-white" /> : <Dumbbell className="w-4 h-4 text-white" />}</span>
          <span className="flex-1 min-w-0">
            <span className="block font-semibold truncate">{w.title}</span>
            <span className="block text-xs text-[var(--muted)]">{state.names[w.person] || "Someone"} · {w.date} · {w.minutes} min{w.km ? ` · ${fmt(w.km)} km` : ""}</span>
            <CountedChip workout={w} onChanged={load} />
          </span>
          <DeleteWorkoutButton workout={w} onDeleted={load} />
        </div>
      ))}
    </section>
  );
};
