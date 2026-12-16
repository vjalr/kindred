import { Play, ListPlus, Shuffle } from "lucide-react";
import { toast } from "sonner";
import { useCouple } from "@/lib/CoupleContext";
import { api, errMsg } from "@/lib/api";
import { Segmented } from "./Segmented";
import { Scoreboard } from "./Scoreboard";
import { PlayersPicker } from "./Players";

const Label = ({ children }) => <p className="text-sm font-semibold uppercase tracking-wider text-[var(--muted)] mb-3">{children}</p>;

export const GameSetup = ({ config, setConfig, onStart, onMovies, players }) => {
  const { state, base, mutate } = useCouple();
  const set = (k) => (v) => setConfig({ ...config, [k]: v });
  const resetDeck = () => mutate(() => api.post(`${base}/game/reset-deck`)).then(() => toast.success("Deck reshuffled")).catch((e) => toast.error(errMsg(e)));

  return (
    <div className="space-y-7" data-testid="game-setup">
      <Scoreboard />
      {players.all.length > 2 && (
        <div className="rise" style={{ animationDelay: "40ms" }}>
          <Label>Who's playing?</Label>
          <PlayersPicker players={players} min={2} allowGuests={false} />
        </div>
      )}
      <div className="rise" style={{ animationDelay: "80ms" }}>
        <Label>Difficulty</Label>
        <Segmented testid="difficulty" value={config.difficulty} onChange={set("difficulty")}
          options={[{ value: "easy", label: "Easy" }, { value: "hard", label: "Hard" }, { value: "mixed", label: "Mixed" }]} />
      </div>
      <div className="rise" style={{ animationDelay: "140ms" }}>
        <Label>Round timer</Label>
        <Segmented testid="timer" value={config.timer} onChange={set("timer")}
          options={[{ value: 60, label: "60 sec" }, { value: 90, label: "90 sec" }]} />
      </div>
      <div className="rise" style={{ animationDelay: "200ms" }}>
        <Label>Who acts first?</Label>
        {players.playing.length <= 3 ? (
          <Segmented testid="first-actor" value={config.actor} onChange={set("actor")}
            options={players.playing.map((p) => ({ value: p.id, label: p.name }))} />
        ) : (
          <div className="flex flex-wrap gap-2">
            {players.playing.map((p) => (
              <button key={p.id} data-testid={`first-actor-${p.id}`} onClick={() => set("actor")(p.id)}
                className={`press h-11 rounded-full px-4 font-semibold border-2 ${config.actor === p.id ? "bg-[var(--inkbg)] text-white border-[var(--inkbg)]" : "bg-[var(--card)] border-[var(--line)]"}`}>{p.name}</button>
            ))}
          </div>
        )}
      </div>

      <button data-testid="start-charades-button" disabled={players.playing.length < 2} onClick={onStart} className="press w-full h-16 rounded-2xl bg-[var(--terra)] text-white font-display text-xl font-bold flex items-center justify-center gap-2 shadow-lg disabled:opacity-40">
        <Play className="w-6 h-6 fill-white" /> Start game
      </button>

      <div className="grid grid-cols-2 gap-3">
        <button data-testid="manage-movies-button" onClick={onMovies} className="press min-h-[56px] rounded-2xl bg-[var(--card)] border-2 border-[var(--line)] font-semibold flex items-center justify-center gap-2">
          <ListPlus className="w-5 h-5" /> Movies
        </button>
        <button data-testid="reset-deck-button" onClick={resetDeck} className="press min-h-[56px] rounded-2xl bg-[var(--card)] border-2 border-[var(--line)] font-semibold flex items-center justify-center gap-2">
          <Shuffle className="w-5 h-5" /> Reset deck
        </button>
      </div>
      <p className="text-sm text-[var(--muted)] text-center" data-testid="deck-status">
        {state.movies_used} of {state.movies_total} movies played · no repeats until all are used
      </p>
    </div>
  );
};
