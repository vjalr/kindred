import { useEffect, useRef, useState } from "react";
import { Check, Plus, Minus, Flame, Settings, Pencil, Trophy, Shield, Heart, Send, ScanLine } from "lucide-react";
import { toast } from "sonner";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { useCouple } from "@/lib/CoupleContext";
import { api, errMsg, fmt, habitDone, todayStr } from "@/lib/api";
import { colorOf, othersOf } from "@/lib/people";
import { JOURNEY_DAYS, MILESTONES, PERFECT_BONUS, QUEST_XP, nextRank, questLook } from "@/lib/quests";
import { buzz, celebrate, sparkle } from "@/lib/fx";
import { JourneySetup } from "@/components/journey/JourneySetup";
import { SystemFrame, StatBars, LevelUpOverlay, statOfHabit } from "@/components/journey/Status";
import { currentStats, STATS } from "@/lib/assessment";

// ---------- The 66-day ring: one segment per day ----------
const DayRing = ({ j }) => {
  const size = 300, c = size / 2, r = 128, sw = 18;
  const todayIdx = j.finished ? -1 : j.day - 1;
  const arc = (i) => {
    const gap = 0.24; // in segments
    const a1 = ((i + gap / 2) / JOURNEY_DAYS) * 2 * Math.PI - Math.PI / 2;
    const a2 = ((i + 1 - gap / 2) / JOURNEY_DAYS) * 2 * Math.PI - Math.PI / 2;
    return `M ${c + r * Math.cos(a1)} ${c + r * Math.sin(a1)} A ${r} ${r} 0 0 1 ${c + r * Math.cos(a2)} ${c + r * Math.sin(a2)}`;
  };
  return (
    <div className="relative mx-auto w-full max-w-[300px] aspect-square" data-testid="day-ring">
      <svg viewBox={`0 0 ${size} ${size}`} className="w-full h-full" role="img" aria-label={`Day ${j.day} of ${JOURNEY_DAYS}, ${j.won} good days`}>
        {Array.from({ length: JOURNEY_DAYS }, (_, i) => {
          const d = j.days[i];
          let stroke = "var(--soft)", glow = false, opacity = 1;
          if (d && d.won) { stroke = "var(--terra)"; glow = true; }
          else if (d && i === todayIdx) { stroke = d.done ? "color-mix(in srgb, var(--terra) 55%, var(--soft))" : "color-mix(in srgb, var(--terra) 22%, var(--soft))"; }
          else if (d && d.done) { stroke = "color-mix(in srgb, var(--terra) 35%, var(--soft))"; }
          else if (d) { stroke = "var(--line)"; opacity = 0.9; }
          return <path key={i} d={arc(i)} stroke={stroke} strokeWidth={i === todayIdx ? sw + 6 : sw} fill="none" opacity={opacity}
            className={d?.won ? "seg-light" : undefined} style={glow ? { filter: "drop-shadow(0 0 5px var(--glow))" } : undefined} />;
        })}
        {MILESTONES.map((m) => {
          const a = (m.day / JOURNEY_DAYS) * 2 * Math.PI - Math.PI / 2, rr = r - sw - 4;
          const hit = j.won >= m.day;
          return <circle key={m.day} cx={c + rr * Math.cos(a)} cy={c + rr * Math.sin(a)} r={hit ? 4 : 3} fill={hit ? "var(--gold)" : "var(--line)"} />;
        })}
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="text-sm font-semibold text-[var(--muted)]">{j.finished ? "Complete" : "Day"}</span>
        <span className="font-display text-[84px] leading-none font-bold tabular" data-testid="journey-day">{j.finished ? JOURNEY_DAYS : j.day}</span>
        <span className="text-sm font-semibold text-[var(--muted)]">of {JOURNEY_DAYS}</span>
      </div>
    </div>
  );
};

const RankSigil = ({ letter, size = 56 }) => (
  <svg viewBox="0 0 56 56" width={size} height={size} aria-hidden>
    <polygon points="28,3 50,15.5 50,40.5 28,53 6,40.5 6,15.5" fill="var(--violet-soft)" stroke="var(--violet)" strokeWidth="2.5" />
    <text x="28" y="36.5" textAnchor="middle" fontFamily="Chakra Petch, sans-serif" fontWeight="700" fontSize="24" fill="var(--violet)">{letter}</text>
  </svg>
);

const StatusWindow = ({ j, name, habits }) => {
  const nr = nextRank(j.won);
  const byId = Object.fromEntries(habits.map((h) => [h.id, h]));
  const stats = currentStats(j, byId, statOfHabit);
  const top = [...STATS].sort((a, b) => stats[b.id].value - stats[a.id].value)[0];
  return (
    <SystemFrame title="Status" testid="journey-level" right={<span className="text-sm font-semibold text-[var(--muted)]">Class: <b className="text-[var(--ink)]" data-testid="status-class">{top.cls}</b></span>}>
      <div className="flex items-center gap-4">
        <RankSigil letter={j.rank.letter} />
        <div className="flex-1 min-w-0">
          <div className="flex items-baseline justify-between gap-2">
            <p className="font-display text-xl font-bold truncate">{name}</p>
            <p className="font-display text-xl font-bold text-[var(--violet)] shrink-0">Lv. {j.level}</p>
          </div>
          <div className="mt-2 h-2.5 rounded-full bg-[var(--soft)] overflow-hidden">
            <div className="h-full rounded-full bg-[var(--violet)]" style={{ width: `${Math.min(100, (j.level_xp / j.level_need) * 100)}%`, transition: "width 600ms cubic-bezier(.2,.8,.2,1)", boxShadow: "0 0 12px var(--violet)" }} />
          </div>
          <p className="mt-1 text-xs text-[var(--muted)] tabular" data-testid="journey-xp">{j.level_xp} / {j.level_need} XP to level {j.level + 1}</p>
        </div>
      </div>
      <div className="mt-5"><StatBars stats={stats} /></div>
      <p className="mt-4 text-xs text-[var(--muted)]">
        Rank {j.rank.letter}, {j.rank.name}.{nr ? ` ${nr.from - j.won} more good day${nr.from - j.won === 1 ? "" : "s"} to rank ${nr.letter}.` : " The highest there is."}
        {!j.assessment && " Take the assessment to set your real starting stats."}
      </p>
    </SystemFrame>
  );
};

// Remember the last level and rank seen on this phone, to celebrate when they go up.
const useLevelUps = (j, code, me) => {
  const [event, setEvent] = useState(null);
  useEffect(() => {
    if (!j) return;
    const key = `kindred_seen_${code}_${me}`;
    let seen = null;
    try { seen = JSON.parse(localStorage.getItem(key)); } catch { /* storage blocked */ }
    const now = { level: j.level, rank: j.rank.letter, start: j.start };
    if (seen && seen.start === j.start) {
      const order = "EDCBAS";
      if (order.indexOf(now.rank) > order.indexOf(seen.rank)) setEvent({ type: "rank", letter: j.rank.letter, name: j.rank.name, won: j.won });
      else if (now.level > seen.level) setEvent({ type: "level", level: j.level });
    }
    try { localStorage.setItem(key, JSON.stringify(now)); } catch { /* storage blocked */ }
  }, [j?.level, j?.rank?.letter, j?.start, code, me]); // eslint-disable-line react-hooks/exhaustive-deps
  return [event, () => setEvent(null)];
};

// ---------- Today's quests ----------
const QuestRow = ({ habit, value, onSet }) => {
  const done = habitDone(habit, { [habit.id]: value });
  const [float, setFloat] = useState(0);
  const prev = useRef(done);
  const ref = useRef(null);
  useEffect(() => {
    if (done && !prev.current) { setFloat((n) => n + 1); sparkle(ref.current); buzz([12, 25, 18]); }
    prev.current = done;
  }, [done]);
  const look = questLook(habit);
  const amount = habit.type === "amount";
  const toggle = () => { buzz(8); onSet(done ? 0 : 1); };
  return (
    <div data-testid={`quest-${habit.id}`} className={`relative flex items-center gap-3 rounded-2xl p-3 border-2 transition-colors duration-300 ${done ? "border-[var(--terra)] bg-[var(--peach-bg)]" : "border-[var(--line)] bg-[var(--card)]"}`}>
      <span className="w-12 h-12 rounded-xl bg-[var(--soft)] grid place-items-center text-2xl shrink-0">{look.emoji}</span>
      <button disabled={amount} onClick={toggle} className="flex-1 min-w-0 text-left" data-testid={`quest-tap-${habit.id}`}>
        <span className="block font-semibold leading-snug">{habit.name}</span>
        <span className="block text-sm text-[var(--muted)] tabular">
          {amount ? `${fmt(value)} / ${habit.mode === "max" ? "max " : ""}${fmt(habit.goal)} ${habit.unit}` : done ? "Done" : "Tap when done"}
          <span className={`ml-2 font-semibold ${done ? "text-[var(--terra)]" : ""}`}>+{QUEST_XP} XP</span>
        </span>
      </button>
      {amount ? (
        <div className="flex gap-1.5">
          <button data-testid={`quest-minus-${habit.id}`} disabled={value <= 0} onClick={() => { buzz(6); onSet(Math.max(0, value - habit.step)); }} className="press w-10 h-10 rounded-xl bg-[var(--soft)] grid place-items-center disabled:opacity-30" aria-label="Less"><Minus className="w-4 h-4" /></button>
          <button ref={ref} data-testid={`quest-plus-${habit.id}`} onClick={() => { buzz(8); onSet(value + habit.step); }} className="press w-10 h-10 rounded-xl bg-[var(--terra)] text-white grid place-items-center" aria-label="More"><Plus className="w-4 h-4" /></button>
        </div>
      ) : (
        <button ref={ref} data-testid={`quest-check-${habit.id}`} onClick={toggle} aria-label={done ? "Mark not done" : "Mark done"}
          className={`press w-11 h-11 rounded-xl border-2 grid place-items-center shrink-0 ${done ? "bg-[var(--terra)] border-[var(--terra)]" : "border-[var(--line)]"}`}>
          {done && <Check key="t" className="pop w-6 h-6 text-white" strokeWidth={3} />}
        </button>
      )}
      {float > 0 && <span key={float} className="xp-float pointer-events-none absolute right-6 -top-2 font-display font-bold text-[var(--terra)]">+{QUEST_XP} XP</span>}
    </div>
  );
};

// ---------- People on the same journey ----------
const Crew = ({ onCheer }) => {
  const { state, me } = useCouple();
  const others = othersOf(state, me);
  if (!others.length) return null;
  return (
    <section className="space-y-2" data-testid="journey-crew">
      <p className="font-display text-lg font-bold">Together</p>
      {others.map((p) => {
        const j = state.journeys?.[p];
        const quests = j ? j.quests.map((id) => (state.habits[p] || []).find((h) => h.id === id)).filter(Boolean) : [];
        const doneToday = quests.filter((h) => habitDone(h, state.today[p] || {})).length;
        return (
          <div key={p} className="flex items-center gap-3 rounded-2xl bg-[var(--card)] border border-[var(--line)] p-3" data-testid={`crew-${p}`}>
            {j ? <RankSigil letter={j.rank.letter} size={44} /> : <span className="w-11 h-11 rounded-xl bg-[var(--soft)] grid place-items-center"><span className="w-3 h-3 rounded-full" style={{ background: colorOf(state, p) }} /></span>}
            <div className="flex-1 min-w-0">
              <p className="font-semibold truncate">{state.names[p]}</p>
              <p className="text-sm text-[var(--muted)]">
                {j ? (j.finished ? "Finished all 66 days" : `Day ${j.day}, level ${j.level}`) : "Hasn't started yet"}
              </p>
              {j && !j.finished && <p className="text-xs text-[var(--muted)]">{doneToday} of {quests.length} quests done today</p>}
            </div>
            <button data-testid={`crew-cheer-${p}`} onClick={() => onCheer(p, j)} className="press h-11 px-4 rounded-xl font-semibold flex items-center gap-1.5 bg-[var(--soft)]">
              {j ? <><Flame className="w-4 h-4 text-[var(--terra)]" /> Cheer</> : <><Send className="w-4 h-4" /> Invite</>}
            </button>
          </div>
        );
      })}
    </section>
  );
};

const Finished = ({ j, onRestart }) => (
  <section className="rounded-[28px] p-6 text-center space-y-4 border border-[var(--line)] bg-[var(--card)]" data-testid="journey-finished">
    <div className="pop w-20 h-20 mx-auto rounded-3xl bg-[var(--gold)] grid place-items-center shadow-[0_0_40px_var(--glow)]"><Trophy className="w-10 h-10 text-white" /></div>
    <h2 className="text-3xl font-bold">66 days done</h2>
    <p className="text-[var(--muted)]">{j.won} good days, {j.perfect} perfect, level {j.level}, rank {j.rank.letter}. These habits are yours now.</p>
    <button data-testid="journey-restart" onClick={onRestart} className="press w-full h-14 rounded-2xl bg-[var(--terra)] text-white font-display text-lg font-bold">Start a new 66 days</button>
  </section>
);

export default function Journey({ onSettings }) {
  const { state, me, base, mutate } = useCouple();
  const j = state.journeys?.[me];
  const [mode, setMode] = useState(null); // "setup" | "edit" | "assess"
  const [levelEvent, closeLevel] = useLevelUps(j, state.code, me);
  const [ending, setEnding] = useState(false);
  const habits = state.habits[me] || [];
  const quests = j ? j.quests.map((id) => habits.find((h) => h.id === id)).filter(Boolean) : [];
  const values = state.today[me] || {};
  const doneCount = quests.filter((h) => habitDone(h, values)).length;
  const perfect = quests.length > 0 && doneCount === quests.length;
  const prevPerfect = useRef(perfect);
  useEffect(() => {
    if (perfect && !prevPerfect.current) celebrate();
    prevPerfect.current = perfect;
  }, [perfect]);

  if (!j || mode) {
    return (
      <div data-testid="journey-page">
        <JourneySetup existing={mode === "edit" || mode === "assess" ? j : null} assessOnly={mode === "assess"} onDone={() => setMode(null)} onCancel={j ? () => setMode(null) : undefined} />
      </div>
    );
  }

  const setValue = (habitId, value) =>
    mutate(() => api.post(`${base}/log`, { person: me, date: todayStr(), habit_id: habitId, value: Math.round(value * 100) / 100 }), (s) => {
      s.today[me] = { ...s.today[me], [habitId]: value };
      return s;
    }).catch((e) => toast.error(errMsg(e)));

  const cheer = (p, theirs) => {
    const text = theirs ? `🔥 Day ${theirs.day}, ${state.names[p]}! Keep going.` : "Start your 66-day reset with me on Kindred 🔥";
    mutate(() => api.post(`${base}/messages`, { sender: me, to: p, text, kind: theirs ? "proud" : "nudge" }))
      .then(() => { buzz([15, 30, 15]); toast.success(theirs ? `Cheered ${state.names[p]} on` : `Invite sent to ${state.names[p]}`); })
      .catch((e) => toast.error(errMsg(e)));
  };

  const end = () => mutate(() => api.delete(`${base}/journey/${me}`), (s) => { s.journeys[me] = null; return s; })
    .then(() => toast.success("Journey ended")).catch((e) => toast.error(errMsg(e)));

  return (
    <div className="space-y-6 pb-4" data-testid="journey-page">
      <header className="flex items-center justify-between pt-4">
        <div className="min-w-0">
          <p className="text-sm font-semibold text-[var(--muted)]">{state.names[me]}'s reset</p>
          <p className="font-display text-xl font-bold flex items-center gap-1.5" data-testid="journey-chain">
            <Flame className="w-5 h-5 text-[var(--terra)]" /> {j.chain ? `${j.chain}-day chain` : "Start your chain today"}
          </p>
        </div>
        <button data-testid="settings-button" onClick={onSettings} className="press w-12 h-12 rounded-2xl bg-[var(--card)] border border-[var(--line)] grid place-items-center" aria-label="Settings"><Settings className="w-5 h-5" /></button>
      </header>

      <DayRing j={j} />

      {j.finished ? <Finished j={j} onRestart={() => setMode("setup")} /> : (
        <>
          {j.missed_yesterday && (
            <p className="rounded-2xl bg-[var(--warn-bg)] text-[var(--warn-text)] p-4 text-sm font-semibold flex gap-2" data-testid="journey-missed">
              <Shield className="w-5 h-5 shrink-0" /> Yesterday slipped. That's okay. Today keeps your chain alive: never miss twice.
            </p>
          )}
          <section className="space-y-2.5" data-testid="journey-quests-today">
            <div className="flex items-baseline justify-between">
              <h2 className="text-2xl font-bold">Today's quests</h2>
              <span className="text-sm font-semibold text-[var(--muted)] tabular" data-testid="journey-today-count">{doneCount}/{quests.length}</span>
            </div>
            {quests.map((h) => <QuestRow key={h.id} habit={h} value={values[h.id] || 0} onSet={(v) => setValue(h.id, v)} />)}
            {perfect && (
              <p className="pop rounded-2xl p-4 text-center font-display text-lg font-bold bg-[var(--terra)] text-white shadow-[0_8px_30px_var(--glow)]" data-testid="journey-perfect">
                Perfect day! +{PERFECT_BONUS} bonus XP
              </p>
            )}
          </section>
        </>
      )}

      {!j.assessment && !j.finished && (
        <button data-testid="journey-take-assessment" onClick={() => setMode("assess")} className="press w-full text-left rounded-2xl p-4 border-2 border-dashed border-[var(--violet)] bg-[var(--violet-soft)] flex items-center gap-3">
          <ScanLine className="w-6 h-6 text-[var(--violet)] shrink-0" />
          <span><b className="block">Take your assessment</b><span className="text-sm text-[var(--muted)]">24 questions to unlock your real stats, strengths and blind spots.</span></span>
        </button>
      )}

      <StatusWindow j={j} name={state.names[me]} habits={habits} />

      <section className="grid grid-cols-3 gap-2 text-center" data-testid="journey-stats">
        {[[j.won, "good days"], [j.perfect, "perfect days"], [j.xp, "total XP"]].map(([n, l]) => (
          <div key={l} className="rounded-2xl bg-[var(--card-60)] py-3"><p className="font-display text-2xl font-bold tabular">{n}</p><p className="text-xs text-[var(--muted)]">{l}</p></div>
        ))}
      </section>

      <Crew onCheer={cheer} />

      <section className="space-y-2" data-testid="journey-milestones">
        <p className="font-display text-lg font-bold">Milestones</p>
        <div className="flex gap-2 overflow-x-auto no-scrollbar -mx-5 px-5 pb-1">
          {MILESTONES.map((m) => {
            const hit = j.won >= m.day;
            return (
              <div key={m.day} className={`shrink-0 w-[132px] rounded-2xl p-3 border ${hit ? "border-[var(--gold)] bg-[var(--warn-bg)]" : "border-[var(--line)] bg-[var(--card-60)]"}`}>
                <p className={`font-display text-2xl font-bold ${hit ? "text-[var(--gold)]" : "text-[var(--muted)]"}`}>{m.day}</p>
                <p className="font-semibold text-sm">{m.title}</p>
                <p className="text-xs text-[var(--muted)]">{hit ? m.note : `${m.day - j.won} good days to go`}</p>
              </div>
            );
          })}
        </div>
      </section>

      {j.why && (
        <blockquote className="rounded-2xl border-l-4 border-[var(--violet)] bg-[var(--card-60)] p-4" data-testid="journey-why-quote">
          <p className="text-xs font-semibold text-[var(--muted)] flex items-center gap-1"><Heart className="w-3.5 h-3.5" /> Why I started</p>
          <p className="mt-1 text-lg">{j.why}</p>
        </blockquote>
      )}

      <button data-testid="journey-retake" onClick={() => setMode("assess")} className="press w-full h-12 rounded-2xl bg-[var(--card)] border border-[var(--line)] font-semibold flex items-center justify-center gap-2"><ScanLine className="w-4 h-4" /> {j.assessment ? "Retake assessment" : "Take assessment"}</button>
      <div className="grid grid-cols-2 gap-3">
        <button data-testid="journey-edit" onClick={() => setMode("edit")} className="press h-12 rounded-2xl bg-[var(--card)] border border-[var(--line)] font-semibold flex items-center justify-center gap-2"><Pencil className="w-4 h-4" /> Edit quests</button>
        <button data-testid="journey-end" onClick={() => setEnding(true)} className="press h-12 rounded-2xl font-semibold text-[var(--muted)]">End journey</button>
      </div>

      <LevelUpOverlay event={levelEvent} onClose={closeLevel} />
      <AlertDialog open={ending} onOpenChange={setEnding}>
        <AlertDialogContent className="rounded-3xl">
          <AlertDialogHeader>
            <AlertDialogTitle>End your journey?</AlertDialogTitle>
            <AlertDialogDescription>Your ring, XP and level reset. Your habits and their history stay.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Keep going</AlertDialogCancel>
            <AlertDialogAction data-testid="journey-end-confirm" onClick={end}>End journey</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
