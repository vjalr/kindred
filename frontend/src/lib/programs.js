// 30-day (and walk-to-5K) programs. Each day is built from the exercise library
// with a gentle progression, so a program feels like a plan rather than a list.
import { exById } from "./exercises";

const scale = (n, unit, f) => (unit === "sec" ? Math.round((n * f) / 5) * 5 : Math.max(4, Math.round(n * f)));
const progressFor = (day, total) => 1 + 0.7 * ((day - 1) / Math.max(1, total - 1));

// Build a circuit-style day: rotate between move sets and grow the work over time.
const circuit = ({ sets, rest, roundsByWeek }) => (day, total) => {
  const set = sets[(day - 1) % sets.length];
  const f = progressFor(day, total);
  const week = Math.ceil(day / 7);
  return {
    rounds: roundsByWeek[Math.min(week, roundsByWeek.length) - 1],
    rest,
    items: set.map(([id, n]) => [id, scale(n, exById[id].unit, f)]),
  };
};

const STRETCH_DAY = [["cat-cow", 8], ["hamstring-stretch", 40], ["hip-flexor", 40], ["spinal-twist", 40], ["chest-opener", 30], ["balasana", 60]];

const restEvery7 = (build) => (day, total) => (day % 7 === 0 ? { restDay: true, rounds: 1, rest: 5, items: STRETCH_DAY } : build(day, total));

export const PROGRAMS = [
  {
    id: "core-30", name: "30-day core", emoji: "🔥", goal: "strength", level: 1, days: 30,
    blurb: "A stronger middle in 10–15 minutes a day. Planks, crunches and slow control.",
    build: restEvery7(circuit({
      rest: 20, roundsByWeek: [2, 2, 3, 3, 3],
      sets: [
        [["knee-plank", 20], ["crunches", 10], ["dead-bug", 8], ["glute-bridge", 10], ["bird-dog", 8]],
        [["plank", 20], ["heel-touches", 12], ["bicycle", 10], ["superman", 20], ["side-plank", 15]],
        [["standing-crunch", 12], ["reverse-crunch", 8], ["russian-twist", 12], ["plank-shoulder-tap", 8], ["flutter-kicks", 20]],
      ],
    })),
  },
  {
    id: "burn-30", name: "30-day fat-burn kickstart", emoji: "⚡", goal: "loss", level: 1, days: 30,
    blurb: "Low-impact cardio circuits that slowly turn up the heat. No jumping in week one.",
    build: restEvery7((day, total) => {
      const easy = day <= 7;
      return circuit({
        rest: easy ? 25 : 20, roundsByWeek: [2, 3, 3, 3, 4],
        sets: easy ? [
          [["march", 40], ["step-jacks", 30], ["chair-squats", 10], ["standing-crunch", 12], ["punches", 30]],
          [["walk-fast", 60], ["heel-taps", 30], ["reverse-lunges", 8], ["boxer-shuffle", 30], ["wall-pushups", 8]],
        ] : [
          [["jumping-jacks", 30], ["squats", 12], ["mountain-climbers", 20], ["high-knees", 20], ["plank", 20]],
          [["skaters", 30], ["sumo-squats", 12], ["shadow-boxing", 40], ["half-burpees", 6], ["bicycle", 12]],
          [["dance", 60], ["squat-jacks", 20], ["cross-jacks", 30], ["glute-bridge", 12], ["fast-feet", 20]],
        ],
      })(day, total);
    }),
  },
  {
    id: "strength-30", name: "30-day full-body strength", emoji: "💪", goal: "strength", level: 2, days: 30,
    blurb: "Bodyweight strength for legs, arms and back. Two water bottles are all you need.",
    build: restEvery7(circuit({
      rest: 30, roundsByWeek: [2, 3, 3, 4, 4],
      sets: [
        [["squats", 12], ["knee-pushups", 8], ["bottle-rows", 10], ["glute-bridge", 12], ["plank", 25]],
        [["reverse-lunges", 10], ["incline-pushups", 10], ["bottle-press", 10], ["superman-pull", 10], ["side-plank", 20]],
        [["sumo-squats", 14], ["chair-dips", 8], ["bottle-curls", 12], ["step-ups", 10], ["dead-bug", 10]],
      ],
    })),
  },
  {
    id: "yoga-30", name: "30 days of yoga", emoji: "🧘", goal: "flex", level: 1, days: 30,
    blurb: "A short daily flow with breathing. Feel looser, calmer and sleep better.",
    build: (day, total) => {
      const flows = [
        [["tadasana", 30], ["surya-namaskar", 3], ["vrikshasana", 30], ["trikonasana", 30], ["balasana", 45], ["anulom-vilom", 90]],
        [["cat-cow", 8], ["adho-mukha", 30], ["bhujangasana", 30], ["setu-bandha", 30], ["supta-baddha", 60], ["savasana", 90]],
        [["vajrasana", 45], ["virabhadrasana", 30], ["utkatasana", 25], ["malasana", 40], ["paschimottanasana", 45], ["bhramari", 60]],
        [["tiryaka-tadasana", 30], ["anjaneyasana", 30], ["pigeon", 45], ["ardha-matsyendrasana", 30], ["happy-baby", 45], ["savasana", 120]],
      ];
      const f = 1 + 0.5 * ((day - 1) / (total - 1));
      return { rounds: 1, rest: 5, items: flows[(day - 1) % flows.length].map(([id, n]) => [id, scale(n, exById[id].unit, f)]) };
    },
  },
  {
    id: "ten-a-day", name: "10 minutes a day", emoji: "🌱", goal: "fit", level: 1, days: 30,
    blurb: "The gentlest start: ten easy minutes every day to build the habit.",
    build: (day) => {
      const sets = [
        [["march", 60], ["arm-circles", 30], ["chair-squats", 8], ["wall-pushups", 8], ["knee-plank", 15], ["hamstring-stretch", 30]],
        [["step-jacks", 40], ["glute-bridge", 10], ["standing-crunch", 10], ["calf-raises", 12], ["cat-cow", 6], ["balasana", 40]],
        [["dance", 90], ["reverse-lunges", 6], ["bird-dog", 8], ["shoulder-rolls", 30], ["quad-stretch", 30], ["anulom-vilom", 60]],
      ];
      return { rounds: 1, rest: 15, items: sets[(day - 1) % sets.length] };
    },
  },
  {
    id: "walk-to-5k", name: "Walk to 5K", emoji: "🏃", goal: "fit", level: 1, days: 24, outdoor: true,
    blurb: "8 weeks, 3 sessions a week. From walking to jogging 30 minutes non-stop.",
    build: (day) => {
      const week = Math.ceil(day / 3);
      const [jog, walk, reps] = [[60, 90, 8], [90, 120, 6], [180, 90, 4], [300, 150, 3], [480, 180, 2], [600, 120, 2], [1200, 0, 1], [1800, 0, 1]][week - 1];
      const items = [["outdoor-walk", 300]];
      for (let i = 0; i < reps; i++) {
        items.push(["outdoor-jog", jog]);
        if (walk && i < reps - 1) items.push(["outdoor-walk", walk]);
      }
      items.push(["outdoor-walk", 300]);
      return { rounds: 1, rest: 0, items, note: `Week ${week}: jog ${jog >= 60 ? `${jog / 60} min` : `${jog}s`}${walk ? `, walk ${walk >= 60 ? `${walk / 60} min` : `${walk}s`}` : ""}${reps > 1 ? `, ${reps} times` : " non-stop"}.` };
    },
  },
];

export const programById = Object.fromEntries(PROGRAMS.map((p) => [p.id, p]));

export const programDay = (program, day, person) => {
  const d = program.build(day, program.days);
  return {
    id: `${program.id}-d${day}`,
    name: `${program.name} · Day ${day}`,
    goal: program.goal,
    level: program.level,
    rounds: d.rounds,
    rest: d.rest,
    items: d.items,
    restDay: !!d.restDay,
    about: d.restDay ? "Rest day. A gentle optional stretch to help your body recover." : d.note || `Day ${day} of ${program.days}.`,
    program: { id: program.id, person, day },
  };
};

export const nextDay = (program, done = []) => {
  for (let d = 1; d <= program.days; d++) if (!done.includes(d)) return d;
  return null;
};
