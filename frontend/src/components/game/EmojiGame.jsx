import { useMemo, useState } from "react";
import { ArrowLeft, Lightbulb, Eye, Play, RotateCcw, Trophy } from "lucide-react";
import { EMOJI_RIDDLES as EMOJI_MOVIES } from "@/lib/emojiRiddles";
import { Segmented } from "./Segmented";
import { PlayersPicker, usePlayers, WhoGotIt, LocalScores } from "./Players";
import { buzz, celebrate, sparkle } from "@/lib/fx";

const SEEN_KEY = "kindred_emoji_riddles_seen";
const loadSeen = () => { try { return JSON.parse(localStorage.getItem(SEEN_KEY)) || []; } catch { return []; } };
const saveSeen = (s) => { try { localStorage.setItem(SEEN_KEY, JSON.stringify(s.slice(-200))); } catch { /* ignore */ } };
const shuffle = (a) => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };

const Label = ({ children }) => <p className="text-sm font-semibold uppercase tracking-wider text-[var(--muted)] mb-3">{children}</p>;

const buildDeck = (difficulty, count) => {
  const pool = EMOJI_MOVIES.filter((m) => difficulty === "mixed" || m.d === difficulty);
  const seen = new Set(loadSeen());
  const fresh = shuffle(pool.filter((m) => !seen.has(m.id)));
  const deck = fresh.length >= count ? fresh : [...fresh, ...shuffle(pool.filter((m) => seen.has(m.id)))];
  return deck.slice(0, count);
};

export const EmojiGame = ({ onBack }) => {
  const players = usePlayers();
  const [difficulty, setDifficulty] = useState("mixed");
  const [rounds, setRounds] = useState(10);
  const [phase, setPhase] = useState("setup"); // setup | play | end
  const [deck, setDeck] = useState([]);
  const [i, setI] = useState(0);
  const [hint, setHint] = useState(false);
  const [reveal, setReveal] = useState(false);
  const [scores, setScores] = useState({});
  const [last, setLast] = useState(null);
  const card = deck[i];
  const pool = useMemo(() => EMOJI_MOVIES.filter((m) => difficulty === "mixed" || m.d === difficulty).length, [difficulty]);

  const start = () => {
    const d = buildDeck(difficulty, Math.min(rounds, pool));
    setDeck(d); setI(0); setScores({}); setHint(false); setReveal(false); setLast(null); setPhase("play");
  };
  const award = (pid, e) => {
    saveSeen([...loadSeen(), card.id]);
    if (pid) {
      const pts = hint ? 1 : 2;
      setScores((s) => ({ ...s, [pid]: (s[pid] || 0) + pts }));
      setLast(pid);
      buzz([15, 30, 20]);
      sparkle(e?.currentTarget);
    } else { setLast(null); buzz(10); }
    if (i + 1 >= deck.length) { setPhase("end"); celebrate(); return; }
    setI(i + 1); setHint(false); setReveal(false);
  };

  if (phase === "setup") {
    return (
      <div className="space-y-7 pt-4" data-testid="emoji-setup">
        <button data-testid="games-back" onClick={onBack} className="press flex items-center gap-2 font-semibold h-11 px-4 rounded-xl bg-[var(--card)] border border-[var(--line)]"><ArrowLeft className="w-4 h-4" /> Games</button>
        <div>
          <p className="text-5xl">🧈🪰 = ?</p>
          <h1 className="mt-2 text-4xl font-extrabold tracking-tight">Emoji riddles</h1>
          <p className="mt-2 text-[var(--muted)]">Work out the word, phrase, place or idea from the emoji — 🧈🪰 is “butterfly”. First to shout it wins 2 points, 1 if you needed the hint.</p>
        </div>
        <div><Label>Who's playing?</Label><PlayersPicker players={players} min={1} /></div>
        <div><Label>Difficulty</Label><Segmented testid="emoji-difficulty" value={difficulty} onChange={setDifficulty} options={[{ value: "easy", label: "Easy" }, { value: "hard", label: "Hard" }, { value: "mixed", label: "Mixed" }]} /></div>
        <div><Label>Riddles per game</Label><Segmented testid="emoji-rounds" value={rounds} onChange={setRounds} options={[{ value: 10, label: "10" }, { value: 20, label: "20" }, { value: 30, label: "30" }]} /></div>
        <button data-testid="emoji-start" disabled={players.playing.length < 1} onClick={start} className="press w-full h-16 rounded-2xl bg-[var(--terra)] text-white font-display text-xl font-bold flex items-center justify-center gap-2 shadow-lg disabled:opacity-40">
          <Play className="w-6 h-6 fill-white" /> Start
        </button>
        <p className="text-center text-sm text-[var(--muted)]">{EMOJI_MOVIES.length} riddles · easy = words, hard = idioms, science & places · no repeats until you've seen them all</p>
      </div>
    );
  }

  if (phase === "end") {
    const sorted = [...players.playing].sort((a, b) => (scores[b.id] || 0) - (scores[a.id] || 0));
    const winner = sorted[0] && scores[sorted[0].id] ? sorted[0] : null;
    return (
      <div className="space-y-6 pt-10 text-center rise" data-testid="emoji-end">
        <div className="pop w-20 h-20 mx-auto rounded-3xl bg-[var(--gold)] grid place-items-center shadow-lg"><Trophy className="w-10 h-10 text-white" /></div>
        <h1 className="text-4xl font-extrabold tracking-tight">{winner ? `${winner.name} wins!` : "Game over"}</h1>
        <LocalScores players={players.playing} scores={scores} />
        <div className="grid grid-cols-2 gap-3">
          <button data-testid="emoji-again" onClick={start} className="press h-14 rounded-2xl bg-[var(--terra)] text-white font-display font-bold flex items-center justify-center gap-2"><RotateCcw className="w-5 h-5" /> Again</button>
          <button data-testid="emoji-done" onClick={() => setPhase("setup")} className="press h-14 rounded-2xl bg-[var(--card)] border-2 border-[var(--line)] font-display font-bold">Done</button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5 pt-4" data-testid="emoji-play">
      <div className="flex items-center justify-between">
        <button data-testid="emoji-quit" onClick={() => setPhase("end")} className="press flex items-center gap-2 font-semibold h-11 px-4 rounded-xl bg-[var(--card)] border border-[var(--line)]"><ArrowLeft className="w-4 h-4" /> End</button>
        <p className="font-display font-bold text-[var(--muted)]" data-testid="emoji-progress">{i + 1} / {deck.length}</p>
      </div>
      <LocalScores players={players.playing} scores={scores} highlight={last} />

      <div key={card.id} className="rise rounded-[32px] bg-[var(--card)] border border-[var(--line)] shadow-lg p-6 min-h-[260px] flex flex-col items-center justify-center text-center">
        <span className={`rounded-full px-3 py-1 text-xs font-bold uppercase tracking-wider ${card.d === "easy" ? "bg-[var(--ok-bg)] text-[var(--ok-text)]" : "bg-[var(--warn-bg)] text-[var(--warn-text)]"}`}>{card.d}</span>
        <p className="mt-4 text-6xl leading-tight tracking-wider break-words" data-testid="emoji-clue">{card.e}</p>
        {hint && !reveal && <p className="pop mt-4 font-semibold text-[var(--muted)]" data-testid="emoji-hint">{card.h} · starts with “{card.t[0]}” · {card.t.split(" ").length} word{card.t.includes(" ") ? "s" : ""}</p>}
        {reveal && <p className="pop mt-4 font-display text-3xl font-extrabold text-[var(--terra)]" data-testid="emoji-answer">{card.t}</p>}
      </div>

      {!reveal ? (
        <div className="grid grid-cols-2 gap-3">
          <button data-testid="emoji-hint-button" disabled={hint} onClick={() => { buzz(8); setHint(true); }} className="press h-14 rounded-2xl bg-[var(--card)] border-2 border-[var(--line)] font-display font-bold flex items-center justify-center gap-2 disabled:opacity-40"><Lightbulb className="w-5 h-5 text-[var(--gold)]" /> Hint</button>
          <button data-testid="emoji-reveal" onClick={() => { buzz(12); setReveal(true); }} className="press h-14 rounded-2xl bg-[var(--inkbg)] text-white font-display font-bold flex items-center justify-center gap-2"><Eye className="w-5 h-5" /> Show answer</button>
        </div>
      ) : (
        <WhoGotIt players={players.playing} onPick={(pid) => award(pid)} noneLabel="Nobody · next" />
      )}
    </div>
  );
};
