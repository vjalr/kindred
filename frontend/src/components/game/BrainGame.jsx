import { useEffect, useRef, useState } from "react";
import { ArrowLeft, Play, ArrowRight, Trophy, RotateCcw, Check, X as XIcon } from "lucide-react";
import { BRAIN_MODES, makeQuestion } from "@/lib/brain";
import { Segmented } from "./Segmented";
import { PlayersPicker, usePlayers, LocalScores } from "./Players";
import { buzz, celebrate, sparkle } from "@/lib/fx";

const Label = ({ children }) => <p className="text-sm font-semibold uppercase tracking-wider text-[var(--muted)] mb-3">{children}</p>;

// One player's turn: N timed multiple-choice questions.
const Turn = ({ player, mode, count, seconds, level, used, onDone }) => {
  const [i, setI] = useState(0);
  const [q, setQ] = useState(() => makeQuestion(mode, used, level));
  const [phase, setPhase] = useState(q.memorize ? "memorize" : "ask"); // memorize | ask | answered
  const [left, setLeft] = useState(seconds);
  const [chosen, setChosen] = useState(null);
  const [points, setPoints] = useState(0);
  const [right, setRight] = useState(0);
  const [mem, setMem] = useState(3);
  const btn = useRef({});

  useEffect(() => {
    if (phase !== "memorize") return;
    if (mem <= 0) { setPhase("ask"); return; }
    const t = setTimeout(() => setMem((m) => m - 1), 1000);
    return () => clearTimeout(t);
  }, [phase, mem]);

  useEffect(() => {
    if (phase !== "ask") return;
    if (left <= 0) { buzz(200); setChosen(null); setPhase("answered"); return; }
    const t = setTimeout(() => setLeft((l) => l - 1), 1000);
    return () => clearTimeout(t);
  }, [phase, left]);

  const answer = (opt) => {
    if (phase !== "ask") return;
    setChosen(opt);
    setPhase("answered");
    if (opt === q.answer) {
      const pts = 10 + left; // speed bonus
      setPoints((p) => p + pts); setRight((r) => r + 1);
      buzz([12, 25, 18]); sparkle(btn.current[opt]);
    } else buzz(120);
  };
  const next = () => {
    if (i + 1 >= count) { onDone({ points, right }); return; }
    const nq = makeQuestion(mode, used, level);
    setQ(nq); setI(i + 1); setChosen(null); setLeft(seconds); setMem(3); setPhase(nq.memorize ? "memorize" : "ask");
  };

  return (
    <div className="space-y-5" data-testid="brain-turn">
      <div className="flex items-center justify-between">
        <p className="font-display text-2xl font-extrabold flex items-center gap-2"><span className="w-3 h-3 rounded-full" style={{ background: player.color }} />{player.name}</p>
        <p className="font-semibold text-[var(--muted)]" data-testid="brain-progress">{i + 1} / {count} · {points} pts</p>
      </div>
      <div className="h-2 rounded-full bg-[var(--soft)] overflow-hidden">
        <div className="h-full rounded-full" style={{ width: `${phase === "memorize" ? 100 : (left / seconds) * 100}%`, background: left <= 5 && phase === "ask" ? "var(--terra)" : "var(--sage)", transition: "width 1s linear" }} />
      </div>

      <div key={`${i}-${phase === "memorize"}`} className="rise rounded-[28px] bg-[var(--card)] border border-[var(--line)] shadow-md p-6 min-h-[170px] flex flex-col items-center justify-center text-center">
        <span className="rounded-full bg-[var(--soft)] px-3 py-1 text-xs font-bold uppercase tracking-wider text-[var(--muted)]">{q.modeTitle}</span>
        {phase === "memorize" ? (
          <>
            <p className="mt-4 text-5xl tracking-widest leading-tight" data-testid="brain-memorize">{q.memorize.join(" ")}</p>
            <p className="mt-3 text-sm font-semibold text-[var(--muted)]">Remember these! {mem}…</p>
          </>
        ) : (
          <p className={`mt-4 font-display font-extrabold leading-snug ${q.big ? "text-4xl tracking-wide" : "text-2xl"}`} data-testid="brain-prompt">{q.prompt}</p>
        )}
      </div>

      {phase !== "memorize" && (
        <div className="grid grid-cols-2 gap-3" data-testid="brain-options">
          {q.options.map((o) => {
            const isRight = phase === "answered" && o === q.answer;
            const isWrong = phase === "answered" && o === chosen && o !== q.answer;
            return (
              <button key={o} ref={(el) => { btn.current[o] = el; }} data-testid={`brain-option-${o}`} disabled={phase === "answered"} onClick={() => answer(o)}
                className={`press min-h-[64px] rounded-2xl border-2 px-3 font-display font-bold flex items-center justify-center gap-2 ${q.emoji ? "text-4xl" : "text-lg"} ${isRight ? "bg-[var(--sage)] border-[var(--sage)] text-white pop" : isWrong ? "bg-[var(--rose-bg)] border-[var(--terra)] text-[var(--terra)]" : "bg-[var(--card)] border-[var(--line)]"} ${phase === "answered" && !isRight && !isWrong ? "opacity-50" : ""}`}>
                {isRight && <Check className="w-5 h-5 shrink-0" strokeWidth={3} />}{isWrong && <XIcon className="w-5 h-5 shrink-0" strokeWidth={3} />}{o}
              </button>
            );
          })}
        </div>
      )}

      {phase === "answered" && (
        <div className="space-y-3 rise">
          <p className={`text-center font-display font-bold ${chosen === q.answer ? "text-[var(--ok-text)]" : "text-[var(--terra)]"}`} data-testid="brain-feedback">
            {chosen === q.answer ? `Correct! +${10 + left}` : chosen ? `Not quite — it's ${q.answer}` : `Time's up — it's ${q.answer}`}
          </p>
          {q.explain && <p className="text-center text-sm text-[var(--muted)]">{q.explain}</p>}
          <button data-testid="brain-next" onClick={next} className="press w-full h-14 rounded-2xl bg-[var(--terra)] text-white font-display text-lg font-bold flex items-center justify-center gap-2">
            {i + 1 >= count ? "Finish turn" : "Next"} <ArrowRight className="w-5 h-5" />
          </button>
        </div>
      )}
    </div>
  );
};

export const BrainGame = ({ onBack }) => {
  const players = usePlayers();
  const [mode, setMode] = useState("mix");
  const [count, setCount] = useState(5);
  const [seconds, setSeconds] = useState(15);
  const [phase, setPhase] = useState("setup"); // setup | handoff | turn | roundEnd | end
  const [turn, setTurn] = useState(0);
  const [round, setRound] = useState(1);
  const [scores, setScores] = useState({});
  const [last, setLast] = useState(null);
  const used = useRef(new Set());
  const order = players.playing;
  const current = order[turn % Math.max(1, order.length)];

  const start = () => { used.current = new Set(); setScores({}); setTurn(0); setRound(1); setPhase(order.length > 1 ? "handoff" : "turn"); };
  const turnDone = ({ points, right }) => {
    setScores((s) => ({ ...s, [current.id]: (s[current.id] || 0) + points }));
    setLast({ id: current.id, points, right });
    if (turn + 1 >= order.length) { setPhase("roundEnd"); celebrate(); }
    else { setTurn(turn + 1); setPhase("handoff"); }
  };
  const nextRound = () => { setTurn(0); setRound(round + 1); setPhase(order.length > 1 ? "handoff" : "turn"); };

  if (phase === "setup") {
    return (
      <div className="space-y-7 pt-4" data-testid="brain-setup">
        <button data-testid="games-back" onClick={onBack} className="press flex items-center gap-2 font-semibold h-11 px-4 rounded-xl bg-[var(--card)] border border-[var(--line)]"><ArrowLeft className="w-4 h-4" /> Games</button>
        <div>
          <p className="text-5xl">🧠⚡</p>
          <h1 className="mt-2 text-4xl font-extrabold tracking-tight">Brain games</h1>
          <p className="mt-2 text-[var(--muted)]">Take turns on the same phone. Right answers score 10, plus a bonus for every second left.</p>
        </div>
        <div><Label>Who's playing?</Label><PlayersPicker players={players} min={1} /></div>
        <div>
          <Label>Game</Label>
          <div className="grid grid-cols-2 gap-2" data-testid="brain-modes">
            {BRAIN_MODES.map((m) => (
              <button key={m.id} data-testid={`brain-mode-${m.id}`} onClick={() => setMode(m.id)}
                className={`press text-left rounded-2xl p-3 border-2 ${mode === m.id ? "bg-[var(--peach-bg)] border-[var(--terra)]" : "bg-[var(--card)] border-[var(--line)]"}`}>
                <span className="text-2xl">{m.emoji}</span>
                <span className="block font-display font-bold">{m.title}</span>
                <span className="block text-xs text-[var(--muted)]">{m.blurb}</span>
              </button>
            ))}
          </div>
        </div>
        <div><Label>Questions per turn</Label><Segmented testid="brain-count" value={count} onChange={setCount} options={[{ value: 5, label: "5" }, { value: 8, label: "8" }, { value: 10, label: "10" }]} /></div>
        <div><Label>Time per question</Label><Segmented testid="brain-seconds" value={seconds} onChange={setSeconds} options={[{ value: 10, label: "10s" }, { value: 15, label: "15s" }, { value: 25, label: "25s" }]} /></div>
        <button data-testid="brain-start" disabled={order.length < 1} onClick={start} className="press w-full h-16 rounded-2xl bg-[var(--terra)] text-white font-display text-xl font-bold flex items-center justify-center gap-2 shadow-lg disabled:opacity-40">
          <Play className="w-6 h-6 fill-white" /> Start
        </button>
      </div>
    );
  }

  if (phase === "handoff") {
    return (
      <div className="pt-16 space-y-6 text-center rise" data-testid="brain-handoff">
        <p className="text-sm font-semibold uppercase tracking-wider text-[var(--muted)]">Round {round}</p>
        <div className="pop w-24 h-24 mx-auto rounded-full grid place-items-center text-white font-display text-4xl font-extrabold shadow-lg" style={{ background: current.color }}>{current.name[0]}</div>
        <h1 className="text-4xl font-extrabold tracking-tight">Pass the phone to {current.name}</h1>
        <p className="text-[var(--muted)]">{count} questions · {seconds}s each</p>
        {Object.keys(scores).length > 0 && <LocalScores players={order} scores={scores} />}
        <button data-testid="brain-ready" onClick={() => { buzz(15); setPhase("turn"); }} className="press w-full h-16 rounded-2xl bg-[var(--terra)] text-white font-display text-xl font-bold shadow-lg">I'm ready</button>
        <button onClick={() => setPhase("end")} className="press h-11 font-semibold text-[var(--muted)]">End game</button>
      </div>
    );
  }

  if (phase === "turn") {
    return <div className="pt-4"><Turn key={`${round}-${turn}`} player={current} mode={mode} count={count} seconds={seconds} level={Math.min(3, round)} used={used.current} onDone={turnDone} /></div>;
  }

  const sorted = [...order].sort((a, b) => (scores[b.id] || 0) - (scores[a.id] || 0));
  const leader = sorted[0];
  return (
    <div className="space-y-6 pt-10 text-center rise" data-testid={phase === "end" ? "brain-end" : "brain-round-end"}>
      <div className="pop w-20 h-20 mx-auto rounded-3xl bg-[var(--gold)] grid place-items-center shadow-lg"><Trophy className="w-10 h-10 text-white" /></div>
      <h1 className="text-4xl font-extrabold tracking-tight">{order.length === 1 ? `${scores[leader.id] || 0} points` : !scores[leader.id] ? "Game over" : phase === "end" ? `${leader.name} wins!` : `${leader.name} leads!`}</h1>
      {last && order.length === 1 && <p className="text-[var(--muted)]">{last.right} of {count} right. {round < 3 ? "Next round gets a little harder." : ""}</p>}
      <LocalScores players={order} scores={scores} />
      <div className="grid grid-cols-2 gap-3">
        {phase === "roundEnd" ? (
          <button data-testid="brain-next-round" onClick={nextRound} className="press h-14 rounded-2xl bg-[var(--terra)] text-white font-display font-bold flex items-center justify-center gap-2">Round {round + 1} <ArrowRight className="w-5 h-5" /></button>
        ) : (
          <button data-testid="brain-again" onClick={start} className="press h-14 rounded-2xl bg-[var(--terra)] text-white font-display font-bold flex items-center justify-center gap-2"><RotateCcw className="w-5 h-5" /> Again</button>
        )}
        <button data-testid="brain-done" onClick={() => (phase === "roundEnd" ? setPhase("end") : setPhase("setup"))} className="press h-14 rounded-2xl bg-[var(--card)] border-2 border-[var(--line)] font-display font-bold">{phase === "roundEnd" ? "End game" : "Done"}</button>
      </div>
    </div>
  );
};
