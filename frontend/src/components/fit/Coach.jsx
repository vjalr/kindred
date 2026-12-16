import { useEffect, useMemo, useState } from "react";
import { ArrowLeft, ChevronRight, Pencil, Play, Sparkles, Flame, Droplet, Beef, Footprints, Moon, Target, Check, Info } from "lucide-react";
import { toast } from "sonner";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { useCouple } from "@/lib/CoupleContext";
import { api, errMsg, fmt, todayStr } from "@/lib/api";
import { ACTIVITY, COACH_GOALS, coachNumbers, coachTips, habitTargets, todayIndex, weeklyPlan } from "@/lib/coach";
import { routineMinutes } from "@/lib/workouts";
import { Segmented } from "@/components/game/Segmented";
import { buzz, celebrate } from "@/lib/fx";
import { KINDS } from "./ActivityTracker";

const toneCls = { ok: "bg-[var(--ok-bg)] text-[var(--ok-text)]", warn: "bg-[var(--warn-bg)] text-[var(--warn-text)]", bad: "bg-[var(--rose-bg)] text-[var(--terra)]" };

export const useCoach = () => {
  const { state, me } = useCouple();
  const profile = state.profiles?.[me];
  const weight = state.latest_weight?.[me];
  const nums = useMemo(() => coachNumbers(profile, weight?.kg), [profile, weight?.kg]);
  const plan = useMemo(() => weeklyPlan(nums, state.fitness?.[me], state.programs?.[me], me), [nums, state.fitness, state.programs, me]);
  return { profile, weight, nums, plan };
};

// ---------- Profile form ----------
export const ProfileSheet = ({ open, onOpenChange }) => {
  const { state, me, base, mutate } = useCouple();
  const p = state.profiles?.[me];
  const [f, setF] = useState(null);
  const [unit, setUnit] = useState("cm");
  useEffect(() => {
    if (!open) return;
    const cm = p?.height_cm || "";
    const totalIn = cm ? cm / 2.54 : 0;
    setF({
      height_cm: cm, ft: cm ? Math.floor(totalIn / 12) : "", inch: cm ? Math.round(totalIn % 12) : "",
      birth_year: p?.birth_year || "", sex: p?.sex || "", activity: p?.activity || "light", goal: p?.goal || "fit",
      target_kg: p?.target_kg || "", low_impact: !!p?.low_impact, kg: state.latest_weight?.[me]?.kg || "",
    });
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!f) return null;
  const set = (k) => (v) => setF((x) => ({ ...x, [k]: v }));
  const cm = unit === "cm" ? Number(f.height_cm) : Math.round((Number(f.ft) * 12 + Number(f.inch || 0)) * 2.54);
  const valid = cm >= 100 && cm <= 230 && Number(f.birth_year) >= 1920 && Number(f.birth_year) <= 2020 && f.sex && Number(f.kg) > 20;

  const save = async () => {
    try {
      const body = { height_cm: cm, birth_year: Number(f.birth_year), sex: f.sex, activity: f.activity, goal: f.goal, target_kg: Number(f.target_kg) > 25 ? Number(f.target_kg) : null, low_impact: f.low_impact };
      await mutate(async () => {
        await api.put(`${base}/profiles/${me}`, body);
        if (Number(f.kg) !== state.latest_weight?.[me]?.kg) await api.post(`${base}/weights`, { person: me, date: todayStr(), kg: Number(f.kg) });
      });
      buzz([15, 30, 20]);
      toast.success("Your coach is ready");
      onOpenChange(false);
    } catch (e) { toast.error(errMsg(e)); }
  };

  const input = "w-full h-14 rounded-2xl bg-[var(--card)] border-2 border-[var(--line)] px-4 text-lg font-semibold outline-none focus:border-[var(--terra)]";
  const L = ({ children }) => <p className="text-sm font-semibold text-[var(--muted)] mb-1.5">{children}</p>;
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="bottom" className="rounded-t-3xl bg-[var(--sand)] h-[94vh] overflow-y-auto" data-testid="profile-sheet">
        <SheetHeader><SheetTitle className="font-display text-2xl text-left">About you</SheetTitle></SheetHeader>
        <div className="max-w-md mx-auto mt-4 space-y-5 pb-10">
          <p className="text-sm text-[var(--muted)]">Only you see your coach. These numbers stay in your own database.</p>
          <div>
            <div className="flex items-center justify-between"><L>Height</L>
              <div className="flex p-0.5 rounded-lg bg-[var(--soft)] text-xs font-bold mb-1.5">{["cm", "ft"].map((u) => <button key={u} onClick={() => setUnit(u)} className={`px-3 h-7 rounded-md ${unit === u ? "bg-[var(--card)] shadow-sm" : "text-[var(--muted)]"}`}>{u === "cm" ? "cm" : "ft / in"}</button>)}</div>
            </div>
            {unit === "cm" ? (
              <input data-testid="profile-height" type="number" inputMode="decimal" value={f.height_cm} onChange={(e) => set("height_cm")(e.target.value)} placeholder="e.g. 162" className={input} />
            ) : (
              <div className="grid grid-cols-2 gap-2">
                <input type="number" inputMode="numeric" value={f.ft} onChange={(e) => set("ft")(e.target.value)} placeholder="feet" className={input} />
                <input type="number" inputMode="numeric" value={f.inch} onChange={(e) => set("inch")(e.target.value)} placeholder="inches" className={input} />
              </div>
            )}
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div><L>Weight today (kg)</L><input data-testid="profile-weight" type="number" inputMode="decimal" step="0.1" value={f.kg} onChange={(e) => set("kg")(e.target.value)} placeholder="e.g. 64.5" className={input} /></div>
            <div><L>Year of birth</L><input data-testid="profile-birth-year" type="number" inputMode="numeric" value={f.birth_year} onChange={(e) => set("birth_year")(e.target.value)} placeholder="e.g. 1996" className={input} /></div>
          </div>
          <div><L>Body (for the calorie formula)</L><Segmented testid="profile-sex" value={f.sex} onChange={set("sex")} options={[{ value: "female", label: "Female" }, { value: "male", label: "Male" }]} /></div>
          <div>
            <L>Day-to-day activity</L>
            <div className="grid grid-cols-2 gap-2">
              {ACTIVITY.map((a) => (
                <button key={a.id} data-testid={`profile-activity-${a.id}`} onClick={() => set("activity")(a.id)} className={`press text-left rounded-2xl p-3 border-2 ${f.activity === a.id ? "bg-[var(--peach-bg)] border-[var(--terra)]" : "bg-[var(--card)] border-[var(--line)]"}`}>
                  <span className="block font-display font-bold">{a.label}</span><span className="block text-xs text-[var(--muted)]">{a.hint}</span>
                </button>
              ))}
            </div>
          </div>
          <div>
            <L>Main goal</L>
            <div className="grid grid-cols-2 gap-2">
              {COACH_GOALS.map((g) => (
                <button key={g.id} data-testid={`profile-goal-${g.id}`} onClick={() => set("goal")(g.id)} className={`press h-14 rounded-2xl border-2 font-display font-bold ${f.goal === g.id ? "bg-[var(--inkbg)] text-white border-[var(--inkbg)]" : "bg-[var(--card)] border-[var(--line)]"}`}>{g.emoji} {g.label}</button>
              ))}
            </div>
          </div>
          {(f.goal === "lose" || f.goal === "gain") && <div><L>Target weight (kg, optional)</L><input data-testid="profile-target" type="number" inputMode="decimal" step="0.5" value={f.target_kg} onChange={(e) => set("target_kg")(e.target.value)} placeholder="leave empty and the coach suggests one" className={input} /></div>}
          <label className="flex items-start gap-3 rounded-2xl bg-[var(--card)] border-2 border-[var(--line)] p-4 cursor-pointer">
            <input type="checkbox" data-testid="profile-low-impact" checked={f.low_impact} onChange={(e) => set("low_impact")(e.target.checked)} className="mt-1 w-5 h-5 accent-[var(--terra)]" />
            <span><b className="block">Go easy on my joints</b><span className="text-sm text-[var(--muted)]">Knee or back trouble, or just starting out: no jumping, gentler moves.</span></span>
          </label>
          <button data-testid="profile-save" disabled={!valid} onClick={save} className="press w-full h-16 rounded-2xl bg-[var(--terra)] text-white font-display text-lg font-bold shadow-lg disabled:opacity-40">Save & show my plan</button>
          <p className="text-xs text-[var(--muted)]">The coach gives general guidance, not medical advice. If you're pregnant, have a health condition or take regular medication, check with your doctor before changing diet or exercise.</p>
        </div>
      </SheetContent>
    </Sheet>
  );
};

// ---------- Fitness home card ----------
export const CoachCard = ({ onOpen, onSetup }) => {
  const { state, me } = useCouple();
  const { nums, plan } = useCoach();
  if (!nums) {
    return (
      <button data-testid="coach-setup-card" onClick={onSetup} className="press rise w-full text-left rounded-[28px] p-5 text-white shadow-lg relative overflow-hidden" style={{ background: "linear-gradient(140deg, #2A2160, #4B2F7A)" }}>
        <span className="absolute -right-4 -top-4 text-[90px] opacity-20" aria-hidden>🏋️</span>
        <span className="flex items-center gap-2 text-sm font-semibold text-white/70"><Sparkles className="w-4 h-4" /> Personal coach</span>
        <span className="block mt-1 font-display text-2xl font-extrabold">Meet your coach, {state.names[me]}</span>
        <span className="block mt-1 text-white/80 text-sm">Add your height, weight and goal. Get your BMI, daily targets and a weekly plan made for you.</span>
        <span className="mt-3 inline-flex items-center gap-1 rounded-full bg-white/15 px-4 h-10 font-semibold">Set up in 1 minute <ChevronRight className="w-4 h-4" /></span>
      </button>
    );
  }
  const today = plan[todayIndex()];
  return (
    <button data-testid="coach-card" onClick={onOpen} className="press rise w-full text-left rounded-[28px] p-5 text-white shadow-lg" style={{ background: "linear-gradient(140deg, #2A2160, #4B2F7A)" }}>
      <div className="flex items-center justify-between">
        <span className="flex items-center gap-2 text-sm font-semibold text-white/70"><Sparkles className="w-4 h-4" /> Your coach · today</span>
        <span className={`rounded-full px-3 py-1 text-xs font-bold ${toneCls[nums.info.tone]}`} data-testid="coach-bmi-chip">BMI {nums.bmi} · {nums.info.short}</span>
      </div>
      <p className="mt-2 font-display text-2xl font-extrabold leading-tight" data-testid="coach-today">{today.title}</p>
      <p className="text-sm text-white/75">{today.detail}</p>
      <div className="mt-4 grid grid-cols-3 gap-2 text-center">
        {[[nums.calories, "kcal"], [`${nums.protein}g`, "protein"], [nums.waterGlasses, "glasses"]].map(([n, l]) => (
          <div key={l} className="rounded-2xl bg-white/10 py-2"><p className="font-display text-xl font-extrabold">{n}</p><p className="text-[11px] text-white/70 font-semibold">{l}</p></div>
        ))}
      </div>
      <span className="mt-3 flex items-center justify-end gap-1 text-sm font-semibold text-white/80">Full plan & tips <ChevronRight className="w-4 h-4" /></span>
    </button>
  );
};

// ---------- Coach page ----------
const BmiBar = ({ bmi }) => {
  const min = 15, max = 35;
  const pos = Math.max(0, Math.min(1, (bmi - min) / (max - min)));
  const zones = [[15, 18.5, "#5B9BD5"], [18.5, 23, "#78A083"], [23, 25, "#E5A93C"], [25, 30, "#E2774F"], [30, 35, "#C0504D"]];
  return (
    <div data-testid="bmi-bar">
      <div className="relative h-3 rounded-full overflow-hidden flex">
        {zones.map(([a, b, c]) => <span key={a} style={{ width: `${((b - a) / (max - min)) * 100}%`, background: c }} />)}
      </div>
      <div className="relative h-4">
        <span className="absolute -top-5 w-1 h-6 rounded-full bg-[var(--ink)] border-2 border-[var(--card)] transition-[left] duration-700" style={{ left: `calc(${pos * 100}% - 2px)` }} />
      </div>
      <div className="flex justify-between text-[10px] font-semibold text-[var(--muted)] -mt-2"><span>15</span><span>18.5</span><span>23</span><span>25</span><span>30</span><span>35</span></div>
    </div>
  );
};

export const CoachPage = ({ onBack, onRoutine, onActivity }) => {
  const { state, me, base, mutate } = useCouple();
  const { nums, plan, weight, profile } = useCoach();
  const [editing, setEditing] = useState(!profile);
  const [apply, setApply] = useState(false);
  const ti = todayIndex();

  if (!nums) {
    return (
      <div className="pt-4 space-y-5" data-testid="coach-page">
        <button onClick={onBack} className="press flex items-center gap-2 font-semibold h-11 px-4 rounded-xl bg-[var(--card)] border border-[var(--line)]"><ArrowLeft className="w-4 h-4" /> Fitness</button>
        <p className="text-[var(--muted)]">Tell the coach a little about you to get started.</p>
        <button data-testid="coach-open-profile" onClick={() => setEditing(true)} className="press w-full h-14 rounded-2xl bg-[var(--terra)] text-white font-display font-bold">Set up my coach</button>
        <ProfileSheet open={editing} onOpenChange={setEditing} />
      </div>
    );
  }

  const ww = state.week_workouts?.[me]?.count || 0;
  const plannedSoFar = plan.slice(0, ti).filter((d) => d.kind === "routine").length;
  const tips = coachTips(nums, { weekWorkouts: ww, plannedSoFar, lastWeighIn: weight?.date, todayValues: state.today?.[me], streak: state.streaks?.[me] });
  const targets = habitTargets(nums);
  const habits = state.habits[me] || [];
  const changes = targets.filter((t) => (t.add ? !habits.some((h) => h.name.toLowerCase() === t.name.toLowerCase()) : habits.some((h) => h.id === t.id && h.goal !== t.goal)));

  const applyTargets = async () => {
    setApply(false);
    try {
      await mutate(async () => {
        for (const t of changes) {
          const { id, add, ...body } = t;
          if (add) await api.post(`${base}/habits/${me}`, body);
          else {
            const h = habits.find((x) => x.id === id);
            await api.put(`${base}/habits/${me}/${id}`, { name: h.name, type: "amount", unit: h.unit || body.unit, goal: body.goal, step: h.step || body.step, mode: body.mode });
          }
        }
      });
      celebrate();
      toast.success("Habit goals updated to your coach's targets");
    } catch (e) { toast.error(errMsg(e)); }
  };

  const goalLabel = COACH_GOALS.find((g) => g.id === nums.goal)?.label;
  return (
    <div className="pt-4 space-y-6" data-testid="coach-page">
      <div className="flex items-center justify-between">
        <button data-testid="coach-back" onClick={onBack} className="press flex items-center gap-2 font-semibold h-11 px-4 rounded-xl bg-[var(--card)] border border-[var(--line)]"><ArrowLeft className="w-4 h-4" /> Fitness</button>
        <button data-testid="coach-edit-profile" onClick={() => setEditing(true)} className="press flex items-center gap-2 font-semibold h-11 px-4 rounded-xl bg-[var(--card)] border border-[var(--line)]"><Pencil className="w-4 h-4" /> My details</button>
      </div>
      <div>
        <p className="text-sm font-semibold text-[var(--muted)]">Personal coach</p>
        <h1 className="text-4xl font-extrabold tracking-tight">{state.names[me]}'s plan</h1>
        <p className="text-[var(--muted)]">{profile.height_cm} cm · {fmt(weight.kg)} kg · {nums.age} yrs · {goalLabel}</p>
      </div>

      {nums.warnings.map((w) => <p key={w} className="rounded-2xl bg-[var(--warn-bg)] text-[var(--warn-text)] p-4 text-sm font-semibold flex gap-2"><Info className="w-4 h-4 shrink-0 mt-0.5" />{w}</p>)}

      <section className="rounded-3xl bg-[var(--card)] border border-[var(--line)] p-5 space-y-4 shadow-sm" data-testid="coach-bmi">
        <div className="flex items-end justify-between">
          <div><p className="text-sm font-semibold text-[var(--muted)]">BMI</p><p className="font-display text-5xl font-extrabold" data-testid="coach-bmi-value">{nums.bmi}</p></div>
          <span className={`rounded-full px-3 py-1.5 text-sm font-bold ${toneCls[nums.info.tone]}`}>{nums.info.label}</span>
        </div>
        <BmiBar bmi={nums.bmi} />
        <p className="text-sm text-[var(--muted)]">Healthy weight for your height: <b className="text-[var(--ink)]">{nums.healthy.min}–{nums.healthy.max} kg</b>. Uses the standard WHO adult BMI ranges (healthy 18.5–24.9). BMI is a rough guide, not a diagnosis.</p>
        {nums.target && nums.pace > 0 && (
          <p className="rounded-2xl bg-[var(--soft)] p-3 text-sm flex gap-2" data-testid="coach-pace"><Target className="w-4 h-4 shrink-0 mt-0.5 text-[var(--terra)]" />
            <span>Target <b>{nums.target} kg</b> — {Math.abs(nums.diff)} kg to {nums.diff > 0 ? "lose" : "gain"}. At a safe {nums.pace} kg a week, that's about <b>{nums.weeks} weeks</b>.</span></p>
        )}
      </section>

      <section className="space-y-3" data-testid="coach-targets">
        <p className="font-display text-lg font-bold">Your daily targets</p>
        <div className="grid grid-cols-2 gap-3">
          {[[Flame, "#E2774F", `${nums.calories}`, "kcal a day", `Maintenance ≈ ${nums.tdee}`], [Beef, "#B8687A", `${nums.protein} g`, "protein", "eggs, yogurt, beans, fish"], [Droplet, "#5B9BD5", `${nums.waterGlasses}`, "glasses of water", "250 ml each"], [Footprints, "#78A083", nums.steps.toLocaleString(), "steps", `+ ${nums.exerciseMins} min exercise`], [Moon, "#8C7BB8", "7–9 h", "sleep", "same bedtime daily"]].map(([Icon, color, n, l, sub]) => (
            <div key={l} className="rounded-3xl bg-[var(--card)] border border-[var(--line)] p-4">
              <span className="w-9 h-9 rounded-xl grid place-items-center text-white" style={{ background: color }}><Icon className="w-5 h-5" /></span>
              <p className="mt-2 font-display text-2xl font-extrabold">{n}</p>
              <p className="text-sm font-semibold">{l}</p>
              <p className="text-xs text-[var(--muted)]">{sub}</p>
            </div>
          ))}
          <button data-testid="coach-apply" disabled={!changes.length} onClick={() => setApply(true)} className="press rounded-3xl bg-[var(--terra)] text-white p-4 text-left font-display font-bold flex flex-col justify-between disabled:opacity-50">
            <Check className="w-6 h-6" />
            <span>{changes.length ? "Use these as my habit goals" : "Habit goals match ✓"}</span>
          </button>
        </div>
      </section>

      <section className="space-y-2" data-testid="coach-plan">
        <p className="font-display text-lg font-bold">This week</p>
        {plan.map((d) => {
          const isToday = d.index === ti;
          const mins = d.minutes || (d.routine ? routineMinutes(d.routine) : null);
          const ActIcon = d.activity ? KINDS[d.activity].icon : null;
          return (
            <div key={d.day} data-testid={`plan-${d.day}`} className={`flex items-center gap-3 rounded-2xl p-3 border-2 ${isToday ? "bg-[var(--card)] border-[var(--terra)] shadow-md" : "bg-[var(--card-60)] border-transparent"}`}>
              <span className={`w-12 shrink-0 text-center font-display font-extrabold ${isToday ? "text-[var(--terra)]" : "text-[var(--muted)]"}`}>{isToday ? "Today" : d.day}</span>
              <span className="flex-1 min-w-0">
                <span className="block font-semibold truncate">{d.title}</span>
                <span className="block text-xs text-[var(--muted)] truncate">{d.detail}{mins ? ` · ~${mins} min` : ""}</span>
              </span>
              {d.kind === "routine" && <button data-testid={`plan-start-${d.day}`} onClick={() => onRoutine(d.routine)} className={`press w-11 h-11 shrink-0 rounded-xl grid place-items-center ${isToday ? "bg-[var(--terra)] text-white" : "bg-[var(--soft)]"}`} aria-label="Start"><Play className="w-4 h-4" /></button>}
              {d.kind === "activity" && <button data-testid={`plan-start-${d.day}`} onClick={() => onActivity(d.activity)} className={`press w-11 h-11 shrink-0 rounded-xl grid place-items-center ${isToday ? "bg-[var(--terra)] text-white" : "bg-[var(--soft)]"}`} aria-label="Start"><ActIcon className="w-4 h-4" /></button>}
            </div>
          );
        })}
        <p className="text-xs text-[var(--muted)]">Swap days around if you need to — what matters is the weekly total.{nums.lowImpact ? " Low-impact moves only." : ""}</p>
      </section>

      <section className="space-y-2" data-testid="coach-tips">
        <p className="font-display text-lg font-bold">Coach's tips for you</p>
        {tips.map((t) => (
          <p key={t.text} className="rounded-2xl bg-[var(--card)] border border-[var(--line)] p-4 text-sm flex gap-3"><span className="text-xl leading-none">{t.icon}</span><span>{t.text}</span></p>
        ))}
      </section>
      <p className="text-xs text-[var(--muted)] pb-4">General guidance, not medical advice. Check with your doctor first if you're pregnant, have a health condition or take regular medication.</p>

      <ProfileSheet open={editing} onOpenChange={setEditing} />
      <AlertDialog open={apply} onOpenChange={setApply}>
        <AlertDialogContent className="rounded-3xl">
          <AlertDialogHeader>
            <AlertDialogTitle>Update your habit goals?</AlertDialogTitle>
            <AlertDialogDescription asChild>
              <div className="space-y-1 text-sm">
                {changes.map((t) => <p key={t.name}>{t.add ? "Add" : "Set"} <b>{t.name}</b>: {t.mode === "max" ? "max " : ""}{t.goal.toLocaleString()} {t.unit}</p>)}
              </div>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Not now</AlertDialogCancel>
            <AlertDialogAction data-testid="coach-apply-confirm" onClick={applyTargets}>Update</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};
