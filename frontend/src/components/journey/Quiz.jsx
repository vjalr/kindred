import { useEffect, useState } from "react";
import { ArrowLeft, Sparkles, Target, TriangleAlert, Lightbulb } from "lucide-react";
import { QUESTIONS, STATS, buildAssessment, statById, questStat } from "@/lib/assessment";
import { QUESTS } from "@/lib/quests";
import { buzz } from "@/lib/fx";
import { SystemFrame, StatBars } from "./Status";

// One question per screen. Tapping an answer moves on.
export const QuizFlow = ({ initial = {}, onDone, onCancel }) => {
  const [i, setI] = useState(0);
  const [answers, setAnswers] = useState(initial);
  const q = QUESTIONS[i];
  const pick = (label) => {
    buzz(8);
    const next = { ...answers, [q.id]: label };
    setAnswers(next);
    setTimeout(() => (i + 1 < QUESTIONS.length ? setI(i + 1) : onDone(next)), 220);
  };
  const section = q.setting ? "Your plan" : statById[q.stat].label;
  return (
    <div className="pt-4 space-y-6 min-h-[70vh] flex flex-col" data-testid="quiz">
      <div className="flex items-center gap-3">
        <button data-testid="quiz-back" onClick={() => (i ? setI(i - 1) : onCancel?.())} className="press w-11 h-11 shrink-0 rounded-xl bg-[var(--card)] border border-[var(--line)] grid place-items-center" aria-label="Back"><ArrowLeft className="w-5 h-5" /></button>
        <div className="flex-1">
          <div className="h-2 rounded-full bg-[var(--soft)] overflow-hidden">
            <div className="h-full rounded-full bg-[var(--terra)]" style={{ width: `${((i + 1) / QUESTIONS.length) * 100}%`, transition: "width 300ms ease" }} />
          </div>
          <p className="mt-1.5 text-xs font-semibold text-[var(--muted)] flex justify-between"><span>{section}</span><span className="tabular" data-testid="quiz-progress">{i + 1} / {QUESTIONS.length}</span></p>
        </div>
      </div>
      <div key={q.id} className="rise flex-1 flex flex-col">
        <p className="text-5xl">{q.emoji}</p>
        <h1 className="mt-4 text-3xl font-bold leading-tight" data-testid="quiz-question">{q.text}</h1>
        <div className="mt-6 space-y-2.5" data-testid="quiz-options">
          {q.options.map((o, k) => {
            const on = answers[q.id] === o.label;
            return (
              <button key={o.label} data-testid={`quiz-option-${k}`} onClick={() => pick(o.label)}
                className={`press w-full min-h-[60px] text-left rounded-2xl px-5 border-2 font-semibold text-lg ${on ? "border-[var(--terra)] bg-[var(--peach-bg)]" : "border-[var(--line)] bg-[var(--card)]"}`}>
                {o.label}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};

const STEPS = ["Reading your sleep and energy", "Measuring how much you move", "Checking stress and calm", "Looking at your phone habits", "Weighing time together", "Building your plan"];

export const Analyzing = ({ onDone }) => {
  const [k, setK] = useState(0);
  useEffect(() => {
    if (k >= STEPS.length) { const t = setTimeout(onDone, 350); return () => clearTimeout(t); }
    const t = setTimeout(() => setK(k + 1), 420);
    return () => clearTimeout(t);
  }, [k, onDone]);
  return (
    <div className="pt-16 space-y-8" data-testid="analyzing">
      <SystemFrame title="Analysing" className="overflow-hidden">
        <div className="relative h-24 rounded-xl bg-[var(--soft)] overflow-hidden mb-4"><span className="scan-line" /><div className="absolute inset-0 grid place-items-center font-display text-4xl font-bold text-[var(--violet)]">{Math.min(100, Math.round((k / STEPS.length) * 100))}%</div></div>
        <ul className="space-y-2">
          {STEPS.map((s, n) => (
            <li key={s} className={`flex items-center gap-2 text-sm font-semibold transition-opacity ${n < k ? "opacity-100" : "opacity-30"}`}>
              <span className={`w-2 h-2 rounded-full ${n < k ? "bg-[var(--sage)]" : "bg-[var(--line)]"}`} />{s}
            </li>
          ))}
        </ul>
      </SystemFrame>
    </div>
  );
};

export const AssessmentView = ({ result, name, onNext, nextLabel = "See my plan", secondary }) => (
  <div className="pt-4 space-y-5 rise" data-testid="assessment">
    <div>
      <p className="text-sm font-semibold text-[var(--muted)]">Your assessment</p>
      <h1 className="text-3xl font-bold">Here's where you stand, {name}</h1>
    </div>
    <SystemFrame title="Status" testid="assessment-status" right={<span className="font-display font-bold text-[var(--muted)]">Class: <span className="text-[var(--ink)]" data-testid="assessment-class">{result.cls}</span></span>}>
      <StatBars stats={result.stats} />
      <p className="mt-4 text-sm text-[var(--muted)]">Overall <b className="text-[var(--ink)] tabular">{result.overall}</b> / 100. Every quest you finish adds a point to its stat.</p>
    </SystemFrame>

    {result.strengths.length === 0 && (
      <section className="space-y-2" data-testid="assessment-strengths">
        <p className="font-display text-lg font-bold flex items-center gap-2"><Sparkles className="w-5 h-5 text-[var(--sage)]" /> Strongest area</p>
        <p className="rounded-2xl bg-[var(--card)] border border-[var(--line)] p-4 text-sm"><b style={{ color: result.topStat.color }}>{result.topStat.emoji} {result.topStat.label}.</b> This is your strongest area right now — build on it while you work on the rest.</p>
      </section>
    )}
    {result.strengths.length > 0 && (
      <section className="space-y-2" data-testid="assessment-strengths">
        <p className="font-display text-lg font-bold flex items-center gap-2"><Sparkles className="w-5 h-5 text-[var(--sage)]" /> Strengths</p>
        {result.strengths.map((s) => <p key={s.id} className="rounded-2xl bg-[var(--card)] border border-[var(--line)] p-4 text-sm"><b style={{ color: s.color }}>{s.emoji} {s.label}.</b> {s.strong}</p>)}
      </section>
    )}
    {result.blind.length > 0 && (
      <section className="space-y-2" data-testid="assessment-blind">
        <p className="font-display text-lg font-bold flex items-center gap-2"><TriangleAlert className="w-5 h-5 text-[var(--gold)]" /> Blind spots</p>
        {result.blind.map((s) => <p key={s.id} className="rounded-2xl bg-[var(--card)] border border-[var(--line)] p-4 text-sm"><b style={{ color: s.color }}>{s.emoji} {s.label}.</b> {s.weak}</p>)}
      </section>
    )}
    <section className="rounded-2xl p-4 border-2 border-[var(--terra)] bg-[var(--peach-bg)]" data-testid="assessment-focus">
      <p className="font-display text-lg font-bold flex items-center gap-2"><Target className="w-5 h-5 text-[var(--terra)]" /> Focus first: {result.focusFirst.label}</p>
      <p className="mt-1 text-sm">Your plan puts most of its quests here, because it's what you want most{result.focusFirst.id !== result.goal ? " and where you have the most room to grow" : ""}.</p>
    </section>
    <p className="rounded-2xl bg-[var(--card-60)] p-4 text-sm flex gap-2"><Lightbulb className="w-4 h-4 shrink-0 mt-0.5 text-[var(--gold)]" />{result.obstacleTip}</p>
    <button data-testid="assessment-next" onClick={onNext} className="press w-full h-16 rounded-2xl bg-[var(--terra)] text-white font-display text-lg font-bold shadow-[0_8px_30px_var(--glow)]">{nextLabel}</button>
    {secondary}
  </div>
);

export const PlanView = ({ result, onAccept, onChange }) => {
  const minutes = { gentle: "about 15", balanced: "about 25", challenging: "35 or more" }[result.difficulty];
  return (
    <div className="pt-4 space-y-5 rise" data-testid="plan">
      <div>
        <p className="text-sm font-semibold text-[var(--muted)]">Your 66-day plan</p>
        <h1 className="text-3xl font-bold">{result.picked.length} daily quests, made for you</h1>
        <p className="mt-1 text-[var(--muted)]">{result.difficulty === "gentle" ? "Gentle" : result.difficulty === "balanced" ? "Balanced" : "Challenging"}, {minutes} minutes a day.</p>
      </div>
      <SystemFrame title="Daily quests" testid="plan-quests">
        <ul className="space-y-3">
          {result.picked.map((key) => {
            const q = QUESTS.find((x) => x.key === key);
            const stat = statById[questStat(key)];
            const t = result.targets[key];
            const label = t && q.habit.type === "amount" ? `${q.name}: ${t} ${q.habit.unit}` : q.short || q.name;
            return (
              <li key={key} className="flex items-center gap-3" data-testid={`plan-quest-${key}`}>
                <span className="w-11 h-11 rounded-xl bg-[var(--soft)] grid place-items-center text-xl shrink-0">{q.emoji}</span>
                <span className="flex-1 font-semibold">{label}</span>
                <span className="font-display text-sm font-bold" style={{ color: stat.color }}>+{stat.short}</span>
              </li>
            );
          })}
        </ul>
      </SystemFrame>
      <p className="text-sm text-[var(--muted)]">Each quest earns 10 XP and raises its stat by one point. Finish them all for a 25 XP perfect-day bonus.</p>
      <button data-testid="plan-accept" onClick={onAccept} className="press w-full h-16 rounded-2xl bg-[var(--terra)] text-white font-display text-lg font-bold shadow-[0_8px_30px_var(--glow)]">Accept quests</button>
      <button data-testid="plan-change" onClick={onChange} className="press w-full h-12 rounded-2xl font-semibold text-[var(--muted)]">Change quests</button>
    </div>
  );
};

export { buildAssessment, STATS };
