// Personal coach: body numbers, daily targets, a weekly plan and tips.
// Formulas: BMI with the standard WHO adult cut-offs,
// Mifflin-St Jeor for resting energy, standard activity multipliers.
import { recommend, routineById } from "./workouts";
import { programById, programDay, nextDay } from "./programs";

export const ACTIVITY = [
  { id: "sedentary", label: "Mostly sitting", hint: "Desk job, little walking", mult: 1.2, steps: 6000 },
  { id: "light", label: "Lightly active", hint: "Some walking most days", mult: 1.375, steps: 7500 },
  { id: "moderate", label: "Active", hint: "On your feet a lot or exercise 3–4×/week", mult: 1.55, steps: 9000 },
  { id: "active", label: "Very active", hint: "Hard exercise most days", mult: 1.725, steps: 10000 },
];
export const COACH_GOALS = [
  { id: "lose", label: "Lose weight", emoji: "🔥" },
  { id: "fit", label: "Get fitter", emoji: "⚡" },
  { id: "maintain", label: "Stay as I am", emoji: "🌿" },
  { id: "gain", label: "Build muscle", emoji: "💪" },
];

const round = (n, step = 1) => Math.round(n / step) * step;

export const bmiInfo = (bmi) => {
  if (bmi < 18.5) return { label: "Underweight", short: "Under", tone: "warn", zone: 0 };
  if (bmi < 25) return { label: "Healthy", short: "Healthy", tone: "ok", zone: 1 };
  if (bmi < 30) return { label: "Overweight", short: "Over", tone: "warn", zone: 2 };
  if (bmi < 35) return { label: "Obese (class I)", short: "High", tone: "bad", zone: 3 };
  return { label: "Obese (class II)", short: "High", tone: "bad", zone: 4 };
};

// Everything the coach knows about one person, or null without a profile/weight.
export const coachNumbers = (profile, weightKg) => {
  if (!profile || !weightKg) return null;
  const h = profile.height_cm / 100;
  const age = new Date().getFullYear() - profile.birth_year;
  const bmi = weightKg / (h * h);
  const info = bmiInfo(bmi);
  const healthy = { min: round(18.5 * h * h, 0.5), max: round(24.9 * h * h, 0.5) };
  const bmr = 10 * weightKg + 6.25 * profile.height_cm - 5 * age + (profile.sex === "male" ? 5 : -161);
  const act = ACTIVITY.find((a) => a.id === profile.activity) || ACTIVITY[1];
  const tdee = bmr * act.mult;
  const floor = profile.sex === "male" ? 1500 : 1200;

  // Don't coach weight loss for someone already underweight.
  let goal = profile.goal;
  const warnings = [];
  if (goal === "lose" && bmi < 18.5) { goal = "maintain"; warnings.push("Your BMI is already below the healthy range, so the coach won't plan weight loss. Focus on strength and eating well."); }
  if (profile.target_kg && profile.target_kg < healthy.min) warnings.push(`Your target (${profile.target_kg} kg) is below the healthy range for your height (${healthy.min}–${healthy.max} kg). Consider ${healthy.min} kg or more.`);

  let calories = tdee;
  if (goal === "lose") calories = Math.max(floor, tdee - Math.min(500, tdee * 0.2));
  if (goal === "gain") calories = tdee + 300;
  calories = round(calories, 50);

  // Protein from a sensible reference weight (not inflated by excess weight).
  const refKg = Math.min(weightKg, healthy.max * 1.1);
  const protein = round(refKg * ({ lose: 1.4, gain: 1.6, fit: 1.3, maintain: 1.2 }[goal] || 1.2), 5);
  const waterGlasses = Math.max(6, Math.min(14, Math.round((weightKg * 35) / 250)));
  const steps = act.steps + (goal === "lose" ? 1000 : 0);
  const exerciseMins = goal === "lose" ? 45 : goal === "gain" ? 30 : 35;

  let target = profile.target_kg;
  if (!target && goal === "lose" && bmi >= 25) target = round(Math.max(healthy.max, weightKg * 0.9), 0.5);
  const diff = target ? weightKg - target : 0;
  const pace = Math.abs(diff) > 0.4 ? (goal === "gain" ? 0.25 : 0.5) : 0;
  const weeks = pace ? Math.ceil(Math.abs(diff) / pace) : 0;

  return {
    age, bmi: Math.round(bmi * 10) / 10, info, healthy, bmr: Math.round(bmr), tdee: round(tdee, 50),
    calories, protein, waterGlasses, steps, exerciseMins, sleep: 8, goal, target, diff: Math.round(diff * 10) / 10, pace, weeks, warnings,
    lowImpact: profile.low_impact || bmi >= 27.5,
  };
};

// ---------- weekly plan ----------
const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const TEMPLATES = {
  lose: ["circuit", "walk", "strength", "walk", "circuit", "long", "rest"],
  fit: ["cardio", "strength", "walk", "yoga", "circuit", "long", "rest"],
  maintain: ["circuit", "walk", "strength", "yoga", "walk", "long", "rest"],
  gain: ["strength", "walk", "strength", "yoga", "strength", "walk", "rest"],
};
const LOW_IMPACT = { circuit: ["loss-1", "loss-5", "fit-1"], strength: ["str-1", "str-2", "str-3"], cardio: ["loss-1", "fit-2", "loss-2"], yoga: ["flex-1", "flex-3", "flex-5"] };

export const todayIndex = () => (new Date().getDay() + 6) % 7;

export const weeklyPlan = (nums, fitness, program, person) => {
  if (!nums) return [];
  const level = fitness?.level || 1;
  const tpl = TEMPLATES[nums.goal] || TEMPLATES.fit;
  const prog = program && programById[program.id];
  let progDay = prog ? nextDay(prog, program.done || []) : null;
  const goalFor = { circuit: nums.goal === "lose" ? "loss" : "fit", cardio: "fit", strength: "strength", yoga: "flex" };
  const walkMins = nums.goal === "lose" ? 40 : 30;

  return tpl.map((kind, i) => {
    const base = { day: DAYS[i], index: i };
    if (kind === "rest") return { ...base, kind, title: "Rest & stretch", detail: "Easy walk, stretch, early night.", minutes: 10 };
    if (kind === "walk" || kind === "long") {
      const mins = kind === "long" ? walkMins + 20 : walkMins;
      const run = !nums.lowImpact && nums.goal === "fit" && kind === "walk";
      return { ...base, kind: "activity", activity: run ? "run" : "walk", title: kind === "long" ? `Long walk · ${mins} min` : run ? "Easy run · 25 min" : `Brisk walk · ${mins} min`, detail: kind === "long" ? "Go together — talk, explore, enjoy." : "Fast enough that singing is hard.", minutes: run ? 25 : mins };
    }
    if (prog && progDay && (kind === "circuit" || kind === "strength" || kind === "cardio")) {
      const r = programDay(prog, progDay, person);
      const out = { ...base, kind: "routine", routine: r, title: `${prog.emoji} ${prog.name} · Day ${progDay}`, detail: r.about, minutes: null };
      progDay = progDay < prog.days ? progDay + 1 : null;
      return out;
    }
    const pool = nums.lowImpact && LOW_IMPACT[kind] ? LOW_IMPACT[kind].map((id) => routineById[id]).filter(Boolean) : recommend(goalFor[kind], level);
    const r = pool[i % pool.length];
    return { ...base, kind: "routine", routine: r, title: r.name, detail: { circuit: "Cardio circuit", cardio: "Cardio", strength: "Strength", yoga: "Yoga & mobility" }[kind], minutes: null };
  });
};

// ---------- tips ----------
const PROTEIN_FOODS = "eggs, Greek yogurt, beans, lentils, tofu, cottage cheese, nuts, fish or chicken";

export const coachTips = (nums, ctx) => {
  if (!nums) return [];
  const tips = [];
  const { weekWorkouts = 0, plannedSoFar = 0, lastWeighIn, todayValues = {}, streak = 0 } = ctx;
  if (nums.goal === "lose") tips.push({ icon: "🍽️", text: `Aim for about ${nums.calories} kcal a day. Fill half the plate with vegetables, a quarter with protein, a quarter with whole grains like rice, bread or pasta.` });
  if (nums.goal === "gain") tips.push({ icon: "🍳", text: `Eat about ${nums.calories} kcal a day with protein at every meal. Lift a little heavier or do 1–2 more reps each week.` });
  tips.push({ icon: "🥚", text: `Get about ${nums.protein} g of protein a day — ${PROTEIN_FOODS} all help.` });
  if (nums.lowImpact) tips.push({ icon: "🦵", text: "Your plan is low-impact: no jumping, easier on knees and back. Walking is your best friend — build up slowly." });
  if (nums.info.zone >= 2) tips.push({ icon: "🚶", text: `A ${nums.exerciseMins}-minute walk after dinner helps blood sugar and weight more than you'd think.` });
  if (plannedSoFar > weekWorkouts) tips.push({ icon: "📅", text: `You're ${plannedSoFar - weekWorkouts} session${plannedSoFar - weekWorkouts > 1 ? "s" : ""} behind this week. A 10-minute session still counts!` });
  else if (weekWorkouts > 0) tips.push({ icon: "🏆", text: `${weekWorkouts} workout${weekWorkouts > 1 ? "s" : ""} in the last 7 days — right on track.` });
  if (!lastWeighIn || (Date.now() - new Date(`${lastWeighIn}T00:00:00`).getTime()) / 864e5 > 7) tips.push({ icon: "⚖️", text: "Weigh in once a week — same day, morning, before breakfast — so the coach can track your progress." });
  if ((todayValues.water || 0) < nums.waterGlasses / 2 && new Date().getHours() >= 14) tips.push({ icon: "💧", text: `Only ${todayValues.water || 0} glasses so far — your target is ${nums.waterGlasses}. Keep a bottle on your desk.` });
  if (streak >= 3) tips.push({ icon: "🔥", text: `${streak}-day habit streak. Consistency beats intensity — keep it going.` });
  tips.push({ icon: "😴", text: "Sleep 7–9 hours. Short sleep makes you hungrier and makes workouts feel harder." });
  return tips;
};

// Which habit goals the coach would set (only for habits that exist, plus protein/steps if missing).
export const habitTargets = (nums) => nums && [
  { id: "water", name: "Drink water", type: "amount", unit: "glasses", goal: nums.waterGlasses, step: 1, mode: "min" },
  { id: "walk", name: "Walk / exercise", type: "amount", unit: "mins", goal: nums.exerciseMins, step: 5, mode: "min" },
  { id: "meal", name: "Calories eaten", type: "amount", unit: "kcal", goal: nums.calories, step: 100, mode: "max" },
  { id: "sleep", name: "Sleep", type: "amount", unit: "hours", goal: nums.sleep, step: 0.5, mode: "min" },
  { name: "Protein", type: "amount", unit: "g", goal: nums.protein, step: 10, mode: "min", add: true },
  { name: "Steps", type: "amount", unit: "steps", goal: nums.steps, step: 1000, mode: "min", add: true },
];
