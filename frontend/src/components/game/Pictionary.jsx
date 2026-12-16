import { useEffect, useRef, useState } from "react";
import { ArrowLeft, Play, Eye, EyeOff, Timer, Undo2, Eraser, Trash2, Pencil, FileText, Smartphone, ArrowRight, Trophy, RotateCcw } from "lucide-react";
import { WORDS } from "@/lib/pictionaryWords";
import { Segmented } from "./Segmented";
import { TimerRing } from "./TimerRing";
import { PlayersPicker, usePlayers, WhoGotIt, LocalScores } from "./Players";
import { buzz, celebrate } from "@/lib/fx";

const Label = ({ children }) => <p className="text-sm font-semibold uppercase tracking-wider text-[var(--muted)] mb-3">{children}</p>;
const shuffle = (a) => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
const INKS = ["#2C221E", "#D96B43", "#5B9BD5", "#78A083", "#E5A93C", "#B8687A"];

// Finger-drawing canvas with colours, eraser, undo and clear.
const DrawPad = ({ disabled }) => {
  const canvasRef = useRef(null);
  const strokes = useRef([]);
  const current = useRef(null);
  const [ink, setInk] = useState(INKS[0]);
  const [erase, setErase] = useState(false);
  const [, force] = useState(0);

  const redraw = () => {
    const c = canvasRef.current; if (!c) return;
    const ctx = c.getContext("2d");
    const dpr = window.devicePixelRatio || 1;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = "#FFFFFF"; ctx.fillRect(0, 0, c.width, c.height);
    for (const s of [...strokes.current, current.current].filter(Boolean)) {
      ctx.strokeStyle = s.erase ? "#FFFFFF" : s.color; ctx.lineWidth = s.erase ? 26 : 5; ctx.lineCap = "round"; ctx.lineJoin = "round";
      ctx.beginPath();
      s.pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
      if (s.pts.length === 1) ctx.lineTo(s.pts[0][0] + 0.1, s.pts[0][1]);
      ctx.stroke();
    }
  };

  useEffect(() => {
    const c = canvasRef.current;
    const fit = () => {
      const r = c.getBoundingClientRect(); const dpr = window.devicePixelRatio || 1;
      c.width = r.width * dpr; c.height = r.height * dpr; redraw();
    };
    fit();
    window.addEventListener("resize", fit);
    return () => window.removeEventListener("resize", fit);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const pos = (e) => { const r = canvasRef.current.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  const down = (e) => { if (disabled) return; e.currentTarget.setPointerCapture(e.pointerId); current.current = { color: ink, erase, pts: [pos(e)] }; redraw(); };
  const move = (e) => { if (!current.current) return; current.current.pts.push(pos(e)); redraw(); };
  const up = () => { if (!current.current) return; strokes.current.push(current.current); current.current = null; force((n) => n + 1); };
  const undo = () => { strokes.current.pop(); redraw(); force((n) => n + 1); buzz(6); };
  const clear = () => { strokes.current = []; redraw(); force((n) => n + 1); buzz(10); };

  return (
    <div className="space-y-2" data-testid="draw-pad">
      <canvas ref={canvasRef} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}
        className="w-full h-[36vh] min-h-[220px] rounded-3xl border-2 border-[var(--line)] touch-none bg-white shadow-inner" data-testid="draw-canvas" />
      <div className="flex items-center gap-2">
        {INKS.map((c) => (
          <button key={c} onClick={() => { setInk(c); setErase(false); }} aria-label="Pen colour"
            className={`press w-9 h-9 rounded-full border-4 ${ink === c && !erase ? "border-[var(--terra)] scale-110" : "border-[var(--card)]"}`} style={{ background: c }} />
        ))}
        <span className="flex-1" />
        <button onClick={() => setErase(!erase)} aria-label="Eraser" className={`press w-10 h-10 rounded-xl grid place-items-center border-2 ${erase ? "bg-[var(--inkbg)] text-white border-[var(--inkbg)]" : "bg-[var(--card)] border-[var(--line)]"}`}><Eraser className="w-5 h-5" /></button>
        <button onClick={undo} disabled={!strokes.current.length} aria-label="Undo" className="press w-10 h-10 rounded-xl grid place-items-center bg-[var(--card)] border-2 border-[var(--line)] disabled:opacity-40"><Undo2 className="w-5 h-5" /></button>
        <button onClick={clear} aria-label="Clear" className="press w-10 h-10 rounded-xl grid place-items-center bg-[var(--card)] border-2 border-[var(--line)] text-red-500"><Trash2 className="w-5 h-5" /></button>
      </div>
    </div>
  );
};

export const Pictionary = ({ onBack }) => {
  const players = usePlayers();
  const [mode, setMode] = useState("paper");
  const [source, setSource] = useState("mixed");
  const [timer, setTimer] = useState(90);
  const [phase, setPhase] = useState("setup"); // setup | ready | drawing | result | end
  const [deck, setDeck] = useState([]);
  const [word, setWord] = useState(null);
  const [peek, setPeek] = useState(false);
  const [turn, setTurn] = useState(0);
  const [left, setLeft] = useState(timer);
  const [scores, setScores] = useState({});
  const [result, setResult] = useState(null);
  const [round, setRound] = useState(0);
  const drawer = players.playing[turn % Math.max(1, players.playing.length)];

  useEffect(() => {
    if (phase !== "drawing") return;
    if (left <= 0) { buzz(400); setResult({ guesser: undefined }); setPhase("result"); return; }
    if (left <= 5) buzz(30);
    const t = setTimeout(() => setLeft((l) => l - 1), 1000);
    return () => clearTimeout(t);
  }, [phase, left]);

  const start = () => {
    const tag = (list, kind) => list.map((w) => ({ w, kind }));
    const brainy = [...tag(WORDS.idioms, "Idiom"), ...tag(WORDS.feelings, "Feeling"), ...tag(WORDS.jobs, "Job"), ...tag(WORDS.science, "Science")];
    const words = {
      easy: tag(WORDS.easy, "Draw this"),
      hard: tag(WORDS.hard, "Draw this"),
      brainy,
      mixed: [...tag(WORDS.easy, "Draw this"), ...tag(WORDS.hard, "Draw this"), ...brainy],
    }[source];
    setDeck(shuffle(words)); setScores({}); setTurn(0); setRound(0); setWord(null); setPeek(false); setPhase("ready");
  };
  const draw = () => {
    const [w, ...rest] = deck.length ? deck : shuffle(deck);
    setWord(w); setDeck(rest); setPeek(true); buzz(10);
  };
  const go = () => { setPeek(false); setLeft(timer); setPhase("drawing"); buzz([15, 30, 15]); };
  const gotIt = () => { buzz(20); setResult({ guesser: null, picking: true }); setPhase("result"); };
  const award = (pid) => {
    if (pid) {
      setScores((s) => ({ ...s, [drawer.id]: (s[drawer.id] || 0) + 1, [pid]: (s[pid] || 0) + 1 }));
      celebrate();
    }
    setResult({ guesser: pid });
  };
  const nextTurn = () => {
    setTurn(turn + 1); setRound(round + 1); setWord(null); setResult(null); setPhase("ready");
  };

  if (phase === "setup") {
    return (
      <div className="space-y-7 pt-4" data-testid="pictionary-setup">
        <button data-testid="games-back" onClick={onBack} className="press flex items-center gap-2 font-semibold h-11 px-4 rounded-xl bg-[var(--card)] border border-[var(--line)]"><ArrowLeft className="w-4 h-4" /> Games</button>
        <div>
          <p className="text-5xl">✏️🖼️</p>
          <h1 className="mt-2 text-4xl font-extrabold tracking-tight">Pictionary</h1>
          <p className="mt-2 text-[var(--muted)]">One person draws, everyone else guesses. No letters, no numbers, no talking! The drawer and the guesser both get a point.</p>
        </div>
        <div><Label>Who's playing?</Label><PlayersPicker players={players} min={2} /></div>
        <div>
          <Label>Draw on</Label>
          <div className="grid grid-cols-2 gap-2">
            {[["paper", "Paper", FileText, "App shows the word, timer and scores"], ["phone", "This phone", Smartphone, "Draw with your finger on screen"]].map(([v, l, Icon, d]) => (
              <button key={v} data-testid={`pictionary-mode-${v}`} onClick={() => setMode(v)}
                className={`press text-left rounded-2xl p-3 border-2 ${mode === v ? "bg-[var(--peach-bg)] border-[var(--terra)]" : "bg-[var(--card)] border-[var(--line)]"}`}>
                <Icon className="w-5 h-5 text-[var(--terra)]" />
                <span className="block mt-1 font-display font-bold">{l}</span>
                <span className="block text-xs text-[var(--muted)]">{d}</span>
              </button>
            ))}
          </div>
        </div>
        <div><Label>Words</Label><p className="text-xs text-[var(--muted)] -mt-2 mb-3">Brainy = idioms, feelings, jobs and science.</p><Segmented testid="pictionary-source" value={source} onChange={setSource} options={[{ value: "easy", label: "Easy" }, { value: "hard", label: "Hard" }, { value: "brainy", label: "Brainy" }, { value: "mixed", label: "Mixed" }]} /></div>
        <div><Label>Timer</Label><Segmented testid="pictionary-timer" value={timer} onChange={setTimer} options={[{ value: 60, label: "60s" }, { value: 90, label: "90s" }, { value: 120, label: "2 min" }]} /></div>
        <button data-testid="pictionary-start" disabled={players.playing.length < 2} onClick={start} className="press w-full h-16 rounded-2xl bg-[var(--terra)] text-white font-display text-xl font-bold flex items-center justify-center gap-2 shadow-lg disabled:opacity-40">
          <Play className="w-6 h-6 fill-white" /> Start
        </button>
      </div>
    );
  }

  if (phase === "end") {
    const sorted = [...players.playing].sort((a, b) => (scores[b.id] || 0) - (scores[a.id] || 0));
    const winner = sorted[0] && scores[sorted[0].id] ? sorted[0] : null;
    return (
      <div className="space-y-6 pt-10 text-center rise" data-testid="pictionary-end">
        <div className="pop w-20 h-20 mx-auto rounded-3xl bg-[var(--gold)] grid place-items-center shadow-lg"><Trophy className="w-10 h-10 text-white" /></div>
        <h1 className="text-4xl font-extrabold tracking-tight">{winner ? `${winner.name} wins!` : "Game over"}</h1>
        <p className="text-[var(--muted)]">{round} drawing{round === 1 ? "" : "s"} tonight</p>
        <LocalScores players={players.playing} scores={scores} />
        <div className="grid grid-cols-2 gap-3">
          <button data-testid="pictionary-again" onClick={start} className="press h-14 rounded-2xl bg-[var(--terra)] text-white font-display font-bold flex items-center justify-center gap-2"><RotateCcw className="w-5 h-5" /> Again</button>
          <button data-testid="pictionary-done" onClick={() => setPhase("setup")} className="press h-14 rounded-2xl bg-[var(--card)] border-2 border-[var(--line)] font-display font-bold">Done</button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4 pt-4" data-testid="pictionary-play">
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm text-[var(--muted)]">Drawing now</p>
          <p className="font-display text-3xl font-extrabold truncate flex items-center gap-2" data-testid="pictionary-drawer">
            <span className="w-3 h-3 rounded-full shrink-0" style={{ background: drawer.color }} />{drawer.name}
          </p>
        </div>
        <button data-testid="pictionary-end-button" onClick={() => { celebrate(); setPhase("end"); }} className="press h-11 px-4 rounded-xl bg-[var(--card)] border border-[var(--line)] font-semibold shrink-0">End game</button>
      </div>
      {phase !== "drawing" && <LocalScores players={players.playing} scores={scores} highlight={drawer.id} />}

      {phase === "ready" && (
        <div className="space-y-4 rise">
          <button data-testid="pictionary-word-card" onClick={() => (word ? setPeek(!peek) : draw())}
            className={`press w-full min-h-[200px] rounded-3xl p-6 flex flex-col items-center justify-center text-center shadow-lg border-2 ${peek && word ? "bg-[var(--card)] border-[var(--terra)]" : "bg-[var(--terra)] border-[var(--terra)] text-white"}`}>
            {peek && word ? (
              <>
                <span className="rounded-full px-3 py-1 text-xs font-bold uppercase tracking-wider bg-[var(--soft)] text-[var(--muted)]">{word.kind}</span>
                <span className="mt-4 font-display text-4xl font-extrabold leading-tight" data-testid="pictionary-word">{word.w}</span>
                <span className="mt-4 flex items-center gap-1 text-sm text-[var(--muted)]"><EyeOff className="w-4 h-4" /> Tap to hide</span>
              </>
            ) : (
              <>
                <Eye className="w-10 h-10" />
                <span className="mt-3 font-display text-2xl font-bold">{word ? "Peek at the word" : `${drawer.name}, see your word`}</span>
                <span className="mt-1 text-sm text-white/80">Only {drawer.name} should look</span>
              </>
            )}
          </button>
          <button data-testid="pictionary-go" disabled={!word} onClick={go} className="press w-full h-16 rounded-2xl bg-[var(--inkbg)] text-white font-display text-lg font-bold flex items-center justify-center gap-2 disabled:opacity-40">
            <Timer className="w-5 h-5" /> {word ? `Start drawing · ${timer}s` : "Look at the word first"}
          </button>
          {word && <button data-testid="pictionary-skip-word" onClick={draw} className="press w-full h-11 rounded-xl font-semibold text-[var(--muted)]">Too hard? Get another word</button>}
        </div>
      )}

      {phase === "drawing" && (
        <div className="space-y-4">
          <div className="flex items-center justify-between rounded-3xl bg-[var(--card-70)] border border-[var(--line)] p-3">
            <div className="scale-75 -m-4"><TimerRing left={left} total={timer} /></div>
            <button data-testid="pictionary-peek" onPointerDown={() => setPeek(true)} onPointerUp={() => setPeek(false)} onPointerLeave={() => setPeek(false)}
              className="press flex-1 ml-2 h-12 rounded-2xl bg-[var(--soft)] font-semibold flex items-center justify-center gap-2 select-none">
              {peek ? <b>{word.w}</b> : <><Eye className="w-4 h-4" /> Hold to peek</>}
            </button>
          </div>
          {mode === "paper" && (
            <div className="rounded-3xl bg-[var(--card)] border-2 border-dashed border-[var(--line)] p-8 text-center" data-testid="paper-mode">
              <Pencil className="w-10 h-10 mx-auto text-[var(--terra)]" />
              <p className="mt-3 font-display text-xl font-bold">Draw on paper!</p>
              <p className="text-sm text-[var(--muted)]">Everyone else: shout your guesses.</p>
            </div>
          )}
        </div>
      )}

      {mode === "phone" && (phase === "drawing" || phase === "result") && <DrawPad disabled={phase === "result"} />}

      {phase === "drawing" && (
        <button data-testid="pictionary-got-it" onClick={gotIt} className="press w-full h-16 rounded-2xl bg-[var(--sage)] text-white font-display text-lg font-bold shadow-md">Someone got it!</button>
      )}

      {phase === "result" && (
        <div className="space-y-4 rise" data-testid="pictionary-result">
          <div className={`rounded-2xl p-4 text-center ${result?.guesser || result?.picking ? "bg-[var(--ok-bg)]" : "bg-[var(--rose-bg)]"}`}>
            <p className="text-sm font-semibold text-[var(--muted)]">{result?.picking ? "The word was" : result?.guesser ? "Got it! The word was" : result?.guesser === null ? "Nobody got it. The word was" : "Time's up! The word was"}</p>
            <p className="font-display text-3xl font-extrabold">{word?.w}</p>
          </div>
          {result?.picking && result.guesser === null ? (
            <WhoGotIt players={players.playing} exclude={drawer.id} onPick={award} noneLabel="Nobody" />
          ) : (
            <button data-testid="pictionary-next" onClick={nextTurn} className="press w-full h-16 rounded-2xl bg-[var(--terra)] text-white font-display text-lg font-bold flex items-center justify-center gap-2 shadow-lg">
              Next: {players.playing[(turn + 1) % players.playing.length].name} draws <ArrowRight className="w-5 h-5" />
            </button>
          )}
        </div>
      )}
    </div>
  );
};
