import { useEffect, useState } from "react";
import { X, Check, SkipForward, Timer, ArrowRight } from "lucide-react";
import { toast } from "sonner";
import { useCouple } from "@/lib/CoupleContext";
import { api, errMsg } from "@/lib/api";
import { buzz, celebrate } from "@/lib/fx";
import { MovieCard } from "./MovieCard";
import { TimerRing } from "./TimerRing";
import { WhoGotIt } from "./Players";

export const GameRound = ({ config, players, onExit }) => {
  const { state, base, mutate } = useCouple();
  const order = players.map((p) => p.id);
  const [actor, setActor] = useState(order.includes(config.actor) ? config.actor : order[0]);
  const [movie, setMovie] = useState(null);
  const [revealed, setRevealed] = useState(false);
  const [loading, setLoading] = useState(false);
  const [left, setLeft] = useState(config.timer);
  const [phase, setPhase] = useState("ready"); // ready | running | picking | timeup | got
  const [guessedBy, setGuessedBy] = useState(null);
  const nextActor = order[(order.indexOf(actor) + 1) % order.length];
  const guessers = players.filter((p) => p.id !== actor);
  const name = (id) => state.names[id];

  useEffect(() => {
    if (phase !== "running") return;
    if (left <= 0) { setPhase("timeup"); setRevealed(true); buzz(400); return; }
    if (left <= 5) buzz(30);
    const t = setTimeout(() => setLeft((l) => l - 1), 1000);
    return () => clearTimeout(t);
  }, [phase, left]);

  const draw = async (reveal) => {
    setLoading(true);
    try {
      const { data } = await api.post(`${base}/game/next`, { difficulty: config.difficulty });
      if (data.deck_reset) toast("All movies played, deck reshuffled!");
      setMovie(data.movie);
      setRevealed(reveal);
    } catch (e) { toast.error(errMsg(e)); }
    finally { setLoading(false); }
  };

  const tapCard = () => (movie ? setRevealed(!revealed) : draw(true));
  const score = async (guesser) => {
    setGuessedBy(guesser);
    setPhase("got"); setRevealed(true);
    if (!guesser) return;
    celebrate();
    try {
      await mutate(() => api.post(`${base}/game/point`, { actor, guesser }));
      toast.success(`+1 to ${name(actor)} and ${name(guesser)}`);
    } catch (e) { toast.error(errMsg(e)); }
  };
  const gotIt = () => (guessers.length === 1 ? score(guessers[0].id) : (buzz(15), setPhase("picking")));
  const nextTurn = () => {
    setActor(nextActor); setMovie(null); setRevealed(false); setLeft(config.timer); setPhase("ready"); setGuessedBy(null);
  };

  const done = phase === "timeup" || phase === "got";
  return (
    <div className="space-y-5 pt-4" data-testid="game-round">
      <div className="flex items-center justify-between">
        <div className="min-w-0">
          <p className="text-sm text-[var(--muted)]">Acting now</p>
          <p className="font-display text-3xl font-extrabold truncate" data-testid="current-actor">{name(actor)}</p>
          <p className="text-sm text-[var(--muted)] truncate" data-testid="current-guesser">{guessers.length === 1 ? `${guessers[0].name} is guessing` : `${guessers.map((g) => g.name).join(", ")} guess`}</p>
        </div>
        <button data-testid="exit-game-button" onClick={onExit} className="press w-12 h-12 shrink-0 rounded-2xl bg-[var(--card)] border border-[var(--line)] grid place-items-center" aria-label="End game"><X className="w-5 h-5" /></button>
      </div>

      <div className="flex items-center justify-between rounded-3xl bg-[var(--card-70)] border border-[var(--line)] p-4 gap-3">
        <TimerRing left={left} total={config.timer} />
        <div className="flex gap-4 pr-1 text-center overflow-x-auto no-scrollbar">
          {players.map((p) => (
            <div key={p.id} className="shrink-0"><p className="text-xs text-[var(--muted)] truncate max-w-[72px]">{p.name}</p><p key={state.scores[p.id]} className="pop font-display text-3xl font-extrabold" data-testid={`round-score-${p.id}`}>{state.scores[p.id] || 0}</p></div>
          ))}
        </div>
      </div>

      {done && (
        <div data-testid="round-result" className={`rise rounded-2xl p-4 font-display text-lg font-bold text-center ${phase === "got" && guessedBy ? "bg-[var(--ok-bg)] text-[var(--ok-text)]" : "bg-[var(--rose-bg)] text-[var(--terra)]"}`}>
          {phase === "got" && guessedBy ? `Got it! A point each for ${name(actor)} and ${name(guessedBy)}.` : phase === "got" ? "No points this time." : "Time's up!"}
        </div>
      )}

      <MovieCard movie={movie} revealed={revealed} loading={loading} onTap={tapCard} />

      {phase === "ready" && (
        <button data-testid="start-timer-button" disabled={!movie} onClick={() => { buzz([15, 30, 15]); setPhase("running"); }} className="press w-full h-16 rounded-2xl bg-[var(--inkbg)] text-white font-display text-lg font-bold flex items-center justify-center gap-2 disabled:opacity-40">
          <Timer className="w-5 h-5" /> {movie ? `Start ${config.timer}s timer` : "Look at the movie first"}
        </button>
      )}
      {phase === "running" && (
        <div className="grid grid-cols-2 gap-3">
          <button data-testid="skip-movie-button" disabled={loading} onClick={() => draw(false)} className="press h-16 rounded-2xl bg-[var(--card)] border-2 border-[var(--line)] font-display text-lg font-bold flex items-center justify-center gap-2"><SkipForward className="w-5 h-5" /> Skip</button>
          <button data-testid="got-it-button" onClick={gotIt} className="press h-16 rounded-2xl bg-[var(--sage)] text-white font-display text-lg font-bold flex items-center justify-center gap-2 shadow-md"><Check className="w-6 h-6" strokeWidth={3} /> Got it!</button>
        </div>
      )}
      {phase === "picking" && <WhoGotIt players={guessers} onPick={score} />}
      {done && (
        <button data-testid="next-turn-button" onClick={nextTurn} className="press w-full h-16 rounded-2xl bg-[var(--terra)] text-white font-display text-lg font-bold flex items-center justify-center gap-2 shadow-lg">
          Next up: {name(nextActor)} acts <ArrowRight className="w-5 h-5" />
        </button>
      )}
    </div>
  );
};
