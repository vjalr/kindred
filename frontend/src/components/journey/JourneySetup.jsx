import { useState } from "react";
import { ArrowLeft, ArrowRight, Check, Flame } from "lucide-react";
import { toast } from "sonner";
import { useCouple } from "@/lib/CoupleContext";
import { api, errMsg } from "@/lib/api";
import { AREAS, QUESTS, matchHabit, questLook } from "@/lib/quests";
import { buildAssessment, questStat } from "@/lib/assessment";
import { QuizFlow, Analyzing, AssessmentView, PlanView } from "./Quiz";
import { buzz, celebrate } from "@/lib/fx";

const MAX = 5;

// Questionnaire → areas → quests → why. Also used to edit an existing journey.
export const JourneySetup = ({ existing, onDone, onCancel, assessOnly = false }) => {
  const { state, me, base, mutate } = useCouple();
  const habits = state.habits[me] || [];
  const editing = !!existing;
  const initialKeys = editing
    ? QUESTS.filter((q) => existing.quest_ids.some((id) => { const h = habits.find((x) => x.id === id); return h && matchHabit([h], q); })).map((q) => q.key)
    : [];
  const [step, setStep] = useState(assessOnly ? "quiz" : editing ? "quests" : "intro");
  const [result, setResult] = useState(null);
  const [answers, setAnswers] = useState(existing?.assessment?.answers || {});
  const [areas, setAreas] = useState(editing ? existing.areas?.length ? existing.areas : [...new Set(QUESTS.filter((q) => initialKeys.includes(q.key)).map((q) => q.area))] : []);
  const [picked, setPicked] = useState(initialKeys);
  // Custom habits already in an existing journey that aren't in the library.
  const extra = editing ? existing.quest_ids.map((id) => habits.find((h) => h.id === id)).filter((h) => h && !QUESTS.some((q) => matchHabit([h], q))) : [];
  const [keepExtra, setKeepExtra] = useState(extra.map((h) => h.id));
  const [why, setWhy] = useState(existing?.why || "");
  const [busy, setBusy] = useState(false);
  const count = picked.length + keepExtra.length;

  const toggleArea = (id) => setAreas((a) => (a.includes(id) ? a.filter((x) => x !== id) : [...a, id]));
  const toggleQuest = (key) => {
    buzz(8);
    setPicked((p) => (p.includes(key) ? p.filter((x) => x !== key) : count >= MAX ? p : [...p, key]));
  };
  const goQuests = () => {
    // Suggest the first quest of each chosen area to get people started.
    if (!picked.length) setPicked(areas.slice(0, 4).map((a) => QUESTS.find((q) => q.area === a).key));
    setStep("quests");
  };

  const begin = async () => {
    setBusy(true);
    try {
      await mutate(async () => {
        const ids = [];
        let current = [...habits];
        for (const key of picked) {
          const q = QUESTS.find((x) => x.key === key);
          const found = matchHabit(current, q);
          const target = result?.targets?.[key];
          if (found) {
            if (target && found.type === "amount" && found.goal !== target) {
              await api.put(`${base}/habits/${me}/${found.id}`, { name: found.name, type: "amount", unit: found.unit, goal: target, step: found.step, mode: found.mode || "min" });
            }
            ids.push(found.id);
            continue;
          }
          const { data } = await api.post(`${base}/habits/${me}`, { name: q.name, ...q.habit, ...(target && q.habit.type === "amount" ? { goal: target } : {}) });
          current = [...current, data];
          ids.push(data.id);
        }
        const usedAreas = [...new Set(picked.map((k) => QUESTS.find((x) => x.key === k).area))];
        await api.put(`${base}/journey/${me}`, {
          quest_ids: [...ids, ...keepExtra], areas: areas.length ? areas : usedAreas, why: why.trim(), ...(editing ? { start: existing.start } : {}),
          ...(result ? { assessment: { answers, stats: result.stats, difficulty: result.difficulty } } : {}),
        });
      });
      if (editing) { buzz(15); toast.success("Quests updated"); }
      else { celebrate(); toast.success("Day 1 starts now. Let's go!"); }
      onDone();
    } catch (e) { toast.error(errMsg(e)); setBusy(false); }
  };

  const Back = ({ to }) => (
    <button data-testid="journey-setup-back" onClick={() => (to ? setStep(to) : onCancel?.())} className="press w-12 h-12 rounded-2xl bg-[var(--card)] border border-[var(--line)] grid place-items-center" aria-label="Back"><ArrowLeft className="w-5 h-5" /></button>
  );

  if (step === "intro") {
    return (
      <div className="pt-6 space-y-7 rise" data-testid="journey-intro">
        <div className="relative w-40 h-40 mx-auto">
          <svg viewBox="0 0 160 160" className="w-full h-full -rotate-90" aria-hidden>
            {Array.from({ length: 66 }, (_, i) => {
              const a = (i / 66) * 2 * Math.PI, a2 = ((i + 0.72) / 66) * 2 * Math.PI, r = 70;
              const lit = i < 23;
              return <path key={i} d={`M ${80 + r * Math.cos(a)} ${80 + r * Math.sin(a)} A ${r} ${r} 0 0 1 ${80 + r * Math.cos(a2)} ${80 + r * Math.sin(a2)}`}
                stroke={lit ? "var(--terra)" : "var(--soft)"} strokeWidth="10" fill="none" style={lit ? { filter: "drop-shadow(0 0 4px var(--glow))" } : undefined} />;
            })}
          </svg>
          <Flame className="absolute inset-0 m-auto w-12 h-12 text-[var(--terra)]" />
        </div>
        <div className="text-center">
          <h1 className="text-4xl font-bold leading-tight">66 days to a new you</h1>
          <p className="mt-3 text-[var(--muted)]">Answer 24 quick questions about how you live now. You'll get your stats, strengths and blind spots, and a plan of daily quests made for you — for 66 days, about how long a new habit takes to feel automatic.</p>
        </div>
        <ul className="space-y-3">
          {[["⚔️", "Every quest you finish earns XP. Level up as you go."], ["🔥", "Each good day lights one piece of your ring."], ["🛡️", "Missed a day? That's fine. Just never miss twice in a row."], ["❤️", `${Object.keys(state.names).length > 1 ? "Your partner sees your day and can cheer you on." : "Invite your partner to start alongside you."}`]].map(([e, t]) => (
            <li key={t} className="flex gap-3 items-start rounded-2xl bg-[var(--card)] border border-[var(--line)] p-4"><span className="text-xl leading-none">{e}</span><span className="text-sm">{t}</span></li>
          ))}
        </ul>
        <button data-testid="journey-intro-start" onClick={() => setStep("quiz")} className="press w-full h-16 rounded-2xl bg-[var(--terra)] text-white font-display text-xl font-bold flex items-center justify-center gap-2 shadow-[0_8px_30px_var(--glow)]">
          Start my assessment <ArrowRight className="w-5 h-5" />
        </button>
      </div>
    );
  }

  if (step === "quiz") {
    return <QuizFlow initial={answers} onCancel={() => (assessOnly ? onCancel?.() : setStep("intro"))} onDone={(a) => { setAnswers(a); setResult(buildAssessment(a)); setStep("analyzing"); }} />;
  }
  if (step === "analyzing") return <Analyzing onDone={() => setStep("assessment")} />;
  if (step === "assessment") {
    if (assessOnly) {
      const saveOnly = async () => {
        setBusy(true);
        try {
          await mutate(() => api.put(`${base}/journey/${me}/assessment`, { answers, stats: result.stats, difficulty: result.difficulty }));
          celebrate(); toast.success("Status updated"); onDone();
        } catch (e) { toast.error(errMsg(e)); setBusy(false); }
      };
      return (
        <AssessmentView result={result} name={state.names[me]} onNext={saveOnly} nextLabel={busy ? "Saving..." : "Save to my status"}
          secondary={<button data-testid="assessment-use-plan" onClick={() => { setPicked(result.picked); setStep("plan"); }} className="press w-full h-12 rounded-2xl font-semibold text-[var(--muted)]">Also switch to the quests it suggests</button>} />
      );
    }
    return <AssessmentView result={result} name={state.names[me]} onNext={() => { setPicked(result.picked); setStep("plan"); }} />;
  }
  if (step === "plan") {
    return <PlanView result={{ ...result, picked }} onAccept={() => (editing ? begin() : setStep("why"))} onChange={() => setStep("quests")} />;
  }

  if (step === "areas") {
    return (
      <div className="pt-4 space-y-6 rise" data-testid="journey-areas">
        <Back to="intro" />
        <div>
          <p className="text-sm font-semibold text-[var(--muted)]">Step 1 of 3</p>
          <h1 className="text-3xl font-bold">What do you want to change?</h1>
          <p className="mt-1 text-[var(--muted)]">Pick the areas that matter most right now.</p>
        </div>
        <div className="grid grid-cols-2 gap-3">
          {AREAS.map((a) => {
            const on = areas.includes(a.id);
            return (
              <button key={a.id} data-testid={`journey-area-${a.id}`} onClick={() => { buzz(6); toggleArea(a.id); }}
                className={`press relative text-left rounded-3xl p-4 border-2 ${on ? "border-[var(--terra)] bg-[var(--peach-bg)]" : "border-[var(--line)] bg-[var(--card)]"}`}>
                <span className="text-3xl">{a.emoji}</span>
                <span className="block mt-2 font-display text-lg font-bold">{a.label}</span>
                <span className="block text-xs text-[var(--muted)]">{a.hint}</span>
                {on && <span className="pop absolute top-3 right-3 w-6 h-6 rounded-full bg-[var(--terra)] grid place-items-center"><Check className="w-4 h-4 text-white" strokeWidth={3} /></span>}
              </button>
            );
          })}
        </div>
        <button data-testid="journey-areas-next" disabled={!areas.length} onClick={goQuests} className="press w-full h-16 rounded-2xl bg-[var(--terra)] text-white font-display text-lg font-bold disabled:opacity-40">Choose my quests</button>
      </div>
    );
  }

  if (step === "quests") {
    const shown = AREAS.filter((a) => areas.includes(a.id));
    const rest = AREAS.filter((a) => !areas.includes(a.id));
    const Group = ({ a }) => (
      <div className="space-y-2">
        <p className="font-display font-bold flex items-center gap-2">{a.emoji} {a.label}</p>
        {QUESTS.filter((q) => q.area === a.id).map((q) => {
          const on = picked.includes(q.key);
          const full = !on && count >= MAX;
          return (
            <button key={q.key} data-testid={`journey-quest-${q.key}`} disabled={full} onClick={() => toggleQuest(q.key)}
              className={`press w-full flex items-center gap-3 rounded-2xl p-3 border-2 text-left ${on ? "border-[var(--terra)] bg-[var(--peach-bg)]" : "border-[var(--line)] bg-[var(--card)]"} disabled:opacity-40`}>
              <span className="w-10 h-10 rounded-xl bg-[var(--soft)] grid place-items-center text-xl shrink-0">{q.emoji}</span>
              <span className="flex-1 font-semibold">{q.short || q.name}</span>
              <span className={`w-7 h-7 rounded-lg border-2 grid place-items-center shrink-0 ${on ? "bg-[var(--terra)] border-[var(--terra)]" : "border-[var(--line)]"}`}>{on && <Check className="w-4 h-4 text-white" strokeWidth={3} />}</span>
            </button>
          );
        })}
      </div>
    );
    return (
      <div className="pt-4 space-y-6 rise" data-testid="journey-quests">
        <Back to={result ? "plan" : editing ? null : "areas"} />
        <div>
          {!editing && !result && <p className="text-sm font-semibold text-[var(--muted)]">Step 2 of 3</p>}
          <h1 className="text-3xl font-bold">{editing ? "Edit your quests" : "Pick your daily quests"}</h1>
          <p className="mt-1 text-[var(--muted)]">3 to 5 works best — small enough to do on a bad day.</p>
        </div>
        <p className={`sticky top-2 z-10 rounded-2xl px-4 py-3 font-display font-bold text-center backdrop-blur-xl border ${count >= 3 ? "bg-[var(--ok-bg)] text-[var(--ok-text)] border-[var(--ok-line)]" : "bg-[var(--card-85)] border-[var(--line)]"}`} data-testid="journey-quest-count">
          {count} of {MAX} picked
        </p>
        {extra.length > 0 && (
          <div className="space-y-2">
            <p className="font-display font-bold">Your own</p>
            {extra.map((h) => {
              const on = keepExtra.includes(h.id);
              return (
                <button key={h.id} onClick={() => setKeepExtra((k) => (on ? k.filter((x) => x !== h.id) : count >= MAX ? k : [...k, h.id]))}
                  className={`press w-full flex items-center gap-3 rounded-2xl p-3 border-2 text-left ${on ? "border-[var(--terra)] bg-[var(--peach-bg)]" : "border-[var(--line)] bg-[var(--card)]"}`}>
                  <span className="w-10 h-10 rounded-xl bg-[var(--soft)] grid place-items-center text-xl shrink-0">{questLook(h).emoji}</span>
                  <span className="flex-1 font-semibold">{h.name}</span>
                </button>
              );
            })}
          </div>
        )}
        {shown.map((a) => <Group key={a.id} a={a} />)}
        {rest.length > 0 && (
          <details className="rounded-2xl bg-[var(--card-60)] p-3">
            <summary className="font-semibold text-[var(--muted)] cursor-pointer">More areas</summary>
            <div className="mt-4 space-y-5">{rest.map((a) => <Group key={a.id} a={a} />)}</div>
          </details>
        )}
        <div className="sticky bottom-24 pt-2">
          <button data-testid="journey-quests-next" disabled={!count || busy} onClick={() => (editing ? begin() : setStep("why"))}
            className="press w-full h-16 rounded-2xl bg-[var(--terra)] text-white font-display text-lg font-bold shadow-[0_8px_30px_var(--glow)] disabled:opacity-40">
            {editing ? (busy ? "Saving..." : "Save quests") : "Next"}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="pt-4 space-y-6 rise" data-testid="journey-why">
      <Back to={result ? "plan" : "quests"} />
      <div>
        <p className="text-sm font-semibold text-[var(--muted)]">Last step</p>
        <h1 className="text-3xl font-bold">Why are you doing this?</h1>
        <p className="mt-1 text-[var(--muted)]">One line you'll see on hard days. Optional.</p>
      </div>
      <textarea data-testid="journey-why-input" value={why} maxLength={140} rows={3} onChange={(e) => setWhy(e.target.value)} placeholder="e.g. To have more energy and feel proud of myself"
        className="w-full rounded-2xl bg-[var(--card)] border-2 border-[var(--line)] p-4 text-lg outline-none focus:border-[var(--terra)] resize-none" />
      <div className="rounded-2xl bg-[var(--card)] border border-[var(--line)] p-4 space-y-2">
        <p className="text-sm font-semibold text-[var(--muted)]">Your daily quests</p>
        {picked.map((k) => { const q = QUESTS.find((x) => x.key === k); return <p key={k} className="flex items-center gap-2 font-semibold"><span>{q.emoji}</span>{q.short || q.name}</p>; })}
      </div>
      <button data-testid="journey-begin" disabled={busy} onClick={begin} className="press w-full h-16 rounded-2xl bg-[var(--terra)] text-white font-display text-xl font-bold flex items-center justify-center gap-2 shadow-[0_8px_30px_var(--glow)] disabled:opacity-40">
        <Flame className="w-6 h-6" /> {busy ? "Starting..." : "Begin day 1"}
      </button>
    </div>
  );
};
