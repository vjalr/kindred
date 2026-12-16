import { EXERCISES, exById } from "./exercises";

export { EXERCISES, exById };
export const GOALS = [
  { id: "loss", label: "Weight loss", blurb: "Burn calories with sweaty, low-rest circuits" },
  { id: "fit", label: "Get fit / stamina", blurb: "Build heart and lung fitness step by step" },
  { id: "strength", label: "Strength / tone", blurb: "Bodyweight strength for legs, arms and core" },
  { id: "flex", label: "Flexibility / yoga", blurb: "Stretch, breathe and move more freely" },
];

export const LEVELS = [
  { id: 1, label: "Beginner" },
  { id: 2, label: "Medium" },
  { id: 3, label: "Advanced" },
];

export const AREAS = ["Cardio", "Legs", "Core", "Upper body", "Full body", "Yoga", "Stretch", "Outdoor"];

const R = (id, name, goal, level, rounds, rest, items, about) => ({ id, name, goal, level, rounds, rest, items, about });

const CURATED = [
  // Weight loss
  R("loss-1", "Gentle fat-burn walk-in", "loss", 1, 2, 20, [["march", 60], ["step-jacks", 40], ["chair-squats", 12], ["standing-crunch", 16], ["punches", 30], ["wall-pushups", 10]], "Low impact, no jumping, kind to knees."),
  R("loss-2", "Kuthu dance cardio", "loss", 1, 3, 30, [["dance", 120], ["march", 30], ["step-jacks", 30]], "Pick your favourite songs and move!"),
  R("loss-3", "10-minute sweat", "loss", 2, 3, 20, [["jumping-jacks", 40], ["squats", 15], ["mountain-climbers", 30], ["high-knees", 30], ["bicycle", 20]], "Quick, effective, gets the heart going."),
  R("loss-4", "Lower-body burner", "loss", 2, 3, 25, [["sumo-squats", 15], ["reverse-lunges", 12], ["skaters", 30], ["glute-bridge", 15], ["squat-pulses", 30]], "Big leg muscles burn the most energy."),
  R("loss-5", "Couch-to-cardio", "loss", 1, 2, 30, [["stair-climb", 60], ["butt-kicks", 30], ["half-burpees", 6], ["heel-touches", 16], ["shadow-boxing", 45]], "A first step into regular cardio."),
  R("loss-6", "HIIT 20/10", "loss", 3, 4, 10, [["burpees", 8], ["jump-squats", 12], ["plank-jacks", 20], ["tuck-jumps", 8], ["fast-feet", 20]], "Hard work, short rest. Advanced."),
  R("loss-7", "Tabata total body", "loss", 3, 4, 10, [["star-jumps", 10], ["jump-lunges", 12], ["mountain-climbers", 20], ["squat-thrusts", 10]], "Four classic tabata rounds."),
  R("loss-8", "Belly & sides", "loss", 2, 3, 20, [["standing-crunch", 20], ["russian-twist", 20], ["flutter-kicks", 30], ["plank", 30], ["cross-jacks", 30]], "Core-focused calorie burner."),
  R("loss-9", "Morning metabolism boost", "loss", 1, 2, 20, [["surya-namaskar", 4], ["jumping-jacks", 30], ["squats", 12], ["kapalbhati", 60]], "Wake up the body before breakfast."),
  // Fitness / stamina
  R("fit-1", "Stamina starter", "fit", 1, 2, 30, [["march", 60], ["jumping-jacks", 30], ["reverse-lunges", 10], ["knee-plank", 20], ["arm-circles", 30]], "Build the habit with an easy full session."),
  R("fit-2", "Stair & step cardio", "fit", 1, 3, 30, [["stair-climb", 90], ["step-ups", 12], ["calf-raises", 15]], "Use your stairs or a sturdy step."),
  R("fit-3", "Cardio ladder", "fit", 2, 3, 20, [["high-knees", 30], ["skaters", 30], ["seal-jacks", 30], ["mountain-climbers", 30], ["inchworm", 6]], "Keep moving, rest only after the round."),
  R("fit-4", "Athlete circuit", "fit", 3, 4, 20, [["burpees", 10], ["jump-lunges", 12], ["bear-crawl", 30], ["plank-updown", 10], ["tuck-jumps", 8]], "Sporty and tough."),
  R("fit-5", "Boxer's round", "fit", 2, 3, 30, [["shadow-boxing", 60], ["fast-feet", 20], ["punches", 30], ["plank-shoulder-tap", 16], ["squat-thrusts", 10]], "Feel like the climax fight scene."),
  R("fit-6", "Couple's cardio date", "fit", 1, 3, 30, [["jumping-jacks", 30], ["squats", 12], ["dance", 60], ["partner-stretch", 30]], "Do it together, side by side."),
  R("fit-7", "Endurance builder", "fit", 2, 3, 20, [["jump-rope", 60], ["sprawl", 8], ["side-plank", 20], ["cross-jacks", 40], ["wall-sit", 40]], "Longer intervals for stamina."),
  R("fit-8", "Quick 7-minute classic", "fit", 2, 1, 10, [["jumping-jacks", 30], ["wall-sit", 30], ["pushups", 10], ["crunches", 15], ["step-ups", 12], ["squats", 15], ["chair-dips", 10], ["plank", 30], ["high-knees", 30], ["lunges", 12], ["plank-updown", 8], ["side-plank", 20]], "The famous 7-minute workout."),
  // Strength / tone
  R("str-1", "Beginner full-body tone", "strength", 1, 2, 30, [["chair-squats", 12], ["wall-pushups", 10], ["glute-bridge", 12], ["bird-dog", 10], ["bottle-curls", 12], ["knee-plank", 20]], "Learn the basic moves well."),
  R("str-2", "Legs & glutes", "strength", 1, 3, 30, [["sumo-squats", 15], ["donkey-kicks", 15], ["fire-hydrants", 15], ["glute-bridge", 15], ["side-leg-raise", 12]], "Shape and strengthen the lower body."),
  R("str-3", "Arms & shoulders", "strength", 1, 3, 30, [["incline-pushups", 10], ["bottle-press", 12], ["bottle-rows", 12], ["bottle-curls", 12], ["arm-circles", 30]], "Use two filled water bottles."),
  R("str-4", "Core strong", "strength", 2, 3, 25, [["plank", 40], ["dead-bug", 12], ["leg-raises", 12], ["side-plank", 25], ["superman", 25]], "Steady, controlled core work."),
  R("str-5", "Push day", "strength", 2, 3, 40, [["pushups", 12], ["wide-pushups", 10], ["chair-dips", 12], ["pike-pushups", 8], ["plank-shoulder-tap", 16]], "Chest, shoulders and triceps."),
  R("str-6", "Lower-body power", "strength", 3, 4, 40, [["jump-squats", 12], ["pistol-assist", 6], ["single-leg-bridge", 10], ["curtsy-lunges", 12], ["wall-sit", 60]], "Explosive and single-leg strength."),
  R("str-7", "Bodyweight beast", "strength", 3, 4, 40, [["diamond-pushups", 10], ["bear-crawl", 40], ["v-ups", 12], ["hollow-hold", 30], ["jump-lunges", 12]], "Advanced full-body challenge."),
  R("str-8", "Tone together", "strength", 2, 3, 30, [["squat-press", 12], ["lunge-twist", 10], ["plank-updown", 8], ["russian-twist", 20], ["crab-walk", 30]], "A balanced toning session."),
  // Flexibility / yoga
  R("flex-1", "Morning yoga flow", "flex", 1, 1, 5, [["tadasana", 30], ["surya-namaskar", 5], ["vrikshasana", 30], ["trikonasana", 40], ["balasana", 45], ["anulom-vilom", 120]], "Gentle start to the day."),
  R("flex-2", "Bedtime unwind", "flex", 1, 1, 5, [["cat-cow", 10], ["balasana", 60], ["spinal-twist", 60], ["figure-four", 60], ["sarvangasana", 120], ["savasana", 180]], "Helps you sleep on time."),
  R("flex-3", "Desk-body reset", "flex", 1, 2, 10, [["neck-rolls", 30], ["shoulder-rolls", 30], ["chest-opener", 30], ["side-bend", 30], ["hamstring-stretch", 40], ["hip-flexor", 40]], "Undo hours of sitting and scrolling."),
  R("flex-4", "Hip opener", "flex", 2, 2, 10, [["malasana", 45], ["baddha-konasana", 60], ["pigeon", 60], ["hip-flexor", 45], ["hip-circles", 30]], "Loosen tight hips."),
  R("flex-5", "Back care", "flex", 1, 2, 10, [["cat-cow", 10], ["bhujangasana", 30], ["bird-dog", 10], ["setu-bandha", 30], ["balasana", 45]], "Gentle strength and stretch for the spine."),
  R("flex-6", "Power yoga", "flex", 2, 2, 10, [["surya-namaskar", 6], ["utkatasana", 40], ["virabhadrasana", 45], ["naukasana", 30], ["adho-mukha", 45]], "Stronger flow, builds heat."),
  R("flex-7", "Deep stretch", "flex", 3, 1, 5, [["dhanurasana", 30], ["ustrasana", 30], ["paschimottanasana", 60], ["pigeon", 60], ["ardha-matsyendrasana", 45], ["savasana", 120]], "Longer holds for deeper range."),
  R("flex-8", "Couple's stretch", "flex", 1, 2, 10, [["partner-stretch", 60], ["toe-touch", 30], ["quad-stretch", 40], ["ankle-circles", 30], ["anulom-vilom", 90]], "Relax and stretch together."),
  R("flex-9", "Breath & calm", "flex", 1, 1, 5, [["anulom-vilom", 180], ["kapalbhati", 60], ["balasana", 60], ["savasana", 180]], "Pranayama for a calm mind."),
];

const STEP_SECONDS_PER_REP = 3;
export const routineMinutes = (r) => {
  if (r.minutes) return r.minutes;
  const work = r.items.reduce((s, [id, n]) => s + (exById[id].unit === "sec" ? n : n * STEP_SECONDS_PER_REP), 0);
  return Math.max(1, Math.round((r.rounds * work + (r.rounds * r.items.length - 1) * r.rest) / 60));
};

const FOCUS = {
  loss: [["Full-body burn", ["Full body", "Cardio", "Legs"]], ["Lower-body burn", ["Legs", "Cardio"]], ["Cardio blast", ["Cardio"]], ["Belly & cardio", ["Core", "Cardio"]], ["Low-impact burn", ["Cardio", "Legs", "Core"], 1]],
  fit: [["Stamina cardio", ["Cardio"]], ["Full-body fitness", ["Full body", "Cardio", "Core"]], ["Legs & lungs", ["Legs", "Cardio"]], ["Core power", ["Core", "Full body"]], ["Boxer's conditioning", ["Cardio", "Upper body", "Core"]]],
  strength: [["Full-body strength", ["Full body", "Legs", "Upper body", "Core"]], ["Legs & glutes", ["Legs"]], ["Arms & shoulders", ["Upper body"]], ["Strong core", ["Core"]], ["Push & pull", ["Upper body", "Full body"]]],
  flex: [["Yoga flow", ["Yoga"]], ["Full stretch", ["Stretch"]], ["Hip & leg opener", ["Yoga", "Stretch"]], ["Back & posture care", ["Yoga", "Stretch", "Core"]], ["Calm body, calm mind", ["Yoga", "Stretch"]]],
};
export const FOCUS_NAMES = Object.fromEntries(Object.entries(FOCUS).map(([g, list]) => [g, list.map((f) => f[0])]));
export const LENGTHS = [10, 15, 20, 30];

const rng = (seedStr) => {
  let a = [...seedStr].reduce((h, c) => (Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0), 2166136261);
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

const generate = () => {
  const out = [];
  for (const [goal, focuses] of Object.entries(FOCUS)) {
    for (const [focus, areas, maxLevel] of focuses) {
      for (const level of [1, 2, 3]) {
        const cap = Math.min(level, maxLevel || 3);
        const pool = EXERCISES.filter((e) => areas.includes(e.area) && e.level <= cap && (goal === "flex" || e.area !== "Yoga"));
        for (const minutes of LENGTHS) {
          for (const v of [1, 2]) {
            const id = `g-${goal}-${focus.replace(/\W+/g, "").toLowerCase()}-${level}-${minutes}-${v}`;
            const rand = rng(id);
            const picks = [...pool].sort(() => rand() - 0.5).slice(0, goal === "flex" ? 7 : 6);
            const work = goal === "flex" ? [45, 60, 60][level - 1] : [30, 40, 45][level - 1];
            const rest = goal === "flex" ? 5 : [25, 20, 15][level - 1];
            const rounds = Math.max(1, Math.round((minutes * 60) / (picks.length * (work + rest))));
            const items = picks.map((e) => [e.id, e.unit === "sec" ? work : Math.max(4, Math.round(work / 3))]);
            out.push({ id, name: `${focus} · ${minutes} min${v === 2 ? " (mix 2)" : ""}`, goal, focus, level, rounds, rest, items, minutes,
              about: `${picks.length} moves, ${rounds} round${rounds > 1 ? "s" : ""}. ${focus} for ${LEVELS[level - 1].label.toLowerCase()}s.` });
          }
        }
      }
    }
  }
  return out;
};

export const ROUTINES = [...CURATED, ...generate()];
export const routineById = Object.fromEntries(ROUTINES.map((r) => [r.id, r]));

export const recommend = (goal, level) => {
  const lv = level || 1;
  const curated = CURATED.filter((r) => r.goal === goal).sort((a, b) => Math.abs(a.level - lv) - Math.abs(b.level - lv));
  const day = new Date().getDate();
  const gen = ROUTINES.filter((r) => r.focus && r.goal === goal && r.level === lv);
  return [...curated.slice(0, 3), ...gen.slice((day * 3) % gen.length).concat(gen).slice(0, 3)];
};
