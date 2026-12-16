import { Trophy, RotateCcw } from "lucide-react";
import { toast } from "sonner";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { useCouple } from "@/lib/CoupleContext";
import { api, errMsg } from "@/lib/api";
import { colorOf, memberIds } from "@/lib/people";

export const Scoreboard = () => {
  const { state, base, mutate } = useCouple();
  const reset = () => mutate(() => api.post(`${base}/game/reset-scores`)).then(() => toast.success("Scores reset")).catch((e) => toast.error(errMsg(e)));

  return (
    <section className="rounded-3xl bg-[var(--inkbg)] text-white p-5 shadow-lg rise" data-testid="scoreboard">
      <div className="flex items-center justify-between">
        <p className="flex items-center gap-2 font-display font-bold"><Trophy className="w-5 h-5 text-[var(--gold)]" /> Scoreboard</p>
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <button data-testid="reset-scores-button" className="press flex items-center gap-1 text-sm text-white/70 hover:text-white px-3 h-9 rounded-full border border-white/20">
              <RotateCcw className="w-4 h-4" /> Reset scores
            </button>
          </AlertDialogTrigger>
          <AlertDialogContent className="rounded-3xl">
            <AlertDialogHeader>
              <AlertDialogTitle>Reset all scores?</AlertDialogTitle>
              <AlertDialogDescription>Everyone's charades scores go back to zero on all phones.</AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel data-testid="reset-scores-cancel">Keep them</AlertDialogCancel>
              <AlertDialogAction data-testid="reset-scores-confirm" onClick={reset}>Reset</AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
      <div className={`mt-4 grid gap-3 ${memberIds(state).length > 2 ? "grid-cols-3" : "grid-cols-2"}`}>
        {memberIds(state).map((p) => (
          <div key={p} className="rounded-2xl bg-white/10 p-4 min-w-0">
            <p className="text-sm text-white/70 truncate flex items-center gap-1.5"><span className="w-2 h-2 rounded-full shrink-0" style={{ background: colorOf(state, p) }} />{state.names[p]}</p>
            <p key={state.scores[p]} className="pop font-display text-5xl font-extrabold" data-testid={`score-${p}`}>{state.scores[p] || 0}</p>
            <p className="text-xs text-white/60 mt-1" data-testid={`acted-${p}`}>{state.acted[p] || 0} acted right</p>
          </div>
        ))}
      </div>
      <p className="mt-3 text-xs text-white/60" data-testid="rounds-count">{state.rounds} movies guessed · actor and guesser each get a point</p>
    </section>
  );
};
