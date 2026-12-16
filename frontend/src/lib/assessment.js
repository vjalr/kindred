// The way-of-life quiz: 24 questions → five stats → strengths, blind spots and a plan.
import { QUESTS } from "./quests";

export const STATS = [
  { id: "str", label: "Strength", short: "STR", emoji: "💪", color: "#F2753A", cls: "Warrior",
    strong: "You move your body and it shows. Keep it as your anchor habit.",
    weak: "Your body isn't getting enough movement. Small daily movement will change how you feel fastest." },
  { id: "vit", label: "Vitality", short: "VIT", emoji: "🌙", color: "#3DD9A0", cls: "Guardian",
    strong: "Your sleep, food and water give you a solid base of energy.",
    weak: "Sleep, water and food are draining your energy. Fixing these makes every other habit easier." },
  { id: "mnd", label: "Mind", short: "MND", emoji: "🧘", color: "#9D7BFF", cls: "Sage",
    strong: "You handle stress well and keep learning. That calm is a real advantage.",
    weak: "Stress is running high and there's little time to switch off. A few quiet minutes a day will help." },
  { id: "foc", label: "Focus", short: "FOC", emoji: "🎯", color: "#5AA9FF", cls: "Strategist",
    strong: "You control your phone instead of the other way round.",
    weak: "Your phone is taking a lot of your attention. Guarding the morning and the bedtime hour is the quickest win." },
  { id: "bnd", label: "Bond", short: "BND", emoji: "❤️", color: "#FF8FB1", cls: "Heart Keeper",
    strong: "You make real time for each other. That's rare — protect it.",
    weak: "Daily life is crowding out time together. Even 15 phone-free minutes a day makes a difference." },
];
export const statById = Object.fromEntries(STATS.map((s) => [s.id, s]));

// Each option: [label, points 0–3, optional tag that triggers a specific quest]
const Q = (id, stat, emoji, text, options) => ({ id, stat, emoji, text, options: options.map(([label, pts, tag]) => ({ label, pts, tag })) });

export const QUESTIONS = [
  // Vitality
  Q("sleep_hours", "vit", "😴", "How many hours do you usually sleep?", [["Less than 6", 0], ["6 to 7", 1], ["7 to 8", 3], ["More than 8", 2]]),
  Q("bedtime", "vit", "🕚", "When do you usually fall asleep?", [["Before 10 pm", 3], ["10 to 11 pm", 3], ["11 pm to midnight", 1, "late"], ["After midnight", 0, "late"]]),
  Q("wake", "vit", "🌅", "How do you feel when you wake up?", [["Exhausted", 0], ["Groggy", 1], ["Okay", 2], ["Fresh and ready", 3]]),
  Q("water", "vit", "💧", "How much water do you drink in a day?", [["Under 4 glasses", 0, "water"], ["4 to 6 glasses", 1, "water"], ["6 to 8 glasses", 2], ["8 or more", 3]]),
  Q("meals", "vit", "🍲", "What are most of your meals like?", [["Takeaway or snacks", 0, "cook"], ["A mix", 1, "cook"], ["Mostly home-cooked", 2], ["Balanced and planned", 3]]),
  Q("sugar", "vit", "🍩", "Sugary drinks or sweets?", [["Several times a day", 0, "sugar"], ["About once a day", 1, "sugar"], ["A few times a week", 2], ["Rarely", 3]]),
  // Strength
  Q("exercise", "str", "🏋️", "How many days a week do you exercise?", [["None", 0], ["1 or 2", 1], ["3 or 4", 2], ["5 or more", 3]]),
  Q("moving", "str", "🚶", "How much do you move on a normal day?", [["Mostly sitting", 0], ["Short walks", 1], ["On my feet a lot", 2], ["Very active", 3]]),
  Q("stairs", "str", "🪜", "Climbing stairs or carrying shopping feels…", [["Hard", 0], ["Fine, but tiring", 1], ["Easy", 2], ["Effortless", 3]]),
  // Mind
  Q("stress", "mnd", "🌪️", "How stressed do you feel most days?", [["Very stressed", 0], ["Quite stressed", 1], ["A little", 2], ["Calm", 3]]),
  Q("mood", "mnd", "🙂", "How is your mood most days?", [["Low", 0], ["Up and down", 1], ["Good", 2], ["Great", 3]]),
  Q("switch_off", "mnd", "🍃", "Do you take time to switch off — quiet time, a walk, meditation?", [["Never", 0], ["Rarely", 1], ["Sometimes", 2], ["Every day", 3]]),
  Q("learning", "mnd", "📚", "How often do you read or learn something new?", [["Almost never", 0, "read"], ["Once a month", 1, "read"], ["Every week", 2], ["Every day", 3]]),
  // Focus
  Q("screen", "foc", "📱", "Phone time a day, outside work?", [["More than 5 hours", 0], ["3 to 5 hours", 1], ["1 to 3 hours", 2], ["Under 1 hour", 3]]),
  Q("morning", "foc", "☀️", "What's the first thing you do after waking up?", [["Scroll social media", 0, "social"], ["Check messages", 1, "social"], ["Get up and get ready", 2], ["My morning routine", 3]]),
  Q("bed_phone", "foc", "🛏️", "Do you use your phone in bed before sleeping?", [["Every night", 0, "phonebed"], ["Often", 1, "phonebed"], ["Sometimes", 2], ["Never", 3]]),
  Q("deep", "foc", "⏳", "Can you focus on one task for a full hour?", [["Hardly ever", 0, "deep"], ["Sometimes", 1, "deep"], ["Mostly", 2], ["Easily", 3]]),
  // Bond
  Q("together", "bnd", "💬", "Phone-free time together on a normal day?", [["Almost none", 0], ["Under 15 minutes", 1], ["15 to 60 minutes", 2], ["More than an hour", 3]]),
  Q("connected", "bnd", "🤝", "How connected do you feel to each other lately?", [["Distant", 0], ["A bit busy", 1], ["Close", 2], ["Very close", 3]]),
  Q("kindness", "bnd", "🎁", "How often do you thank each other or do something kind?", [["Rarely", 0], ["Sometimes", 1], ["Often", 2], ["Every day", 3]]),
  // Plan settings (not scored)
  { id: "goal", emoji: "🏆", text: "What do you want most from these 66 days?", setting: true,
    options: [{ label: "More energy", value: "vit" }, { label: "A fitter body", value: "str" }, { label: "A calmer mind", value: "mnd" }, { label: "Better focus", value: "foc" }, { label: "Closer as a couple", value: "bnd" }] },
  { id: "obstacle", emoji: "🧱", text: "What usually stops you from keeping habits?", setting: true,
    options: [{ label: "Not enough time", value: "time" }, { label: "I lose motivation", value: "motivation" }, { label: "I don't know where to start", value: "start" }, { label: "I'm too tired", value: "tired" }] },
  { id: "minutes", emoji: "⏱️", text: "How much time can you give it each day?", setting: true,
    options: [{ label: "10 minutes", value: "10" }, { label: "20 minutes", value: "20" }, { label: "30 minutes", value: "30" }, { label: "An hour or more", value: "60" }] },
  { id: "difficulty", emoji: "⚔️", text: "How hard should your plan be?", setting: true,
    options: [{ label: "Gentle — easy to keep", value: "gentle" }, { label: "Balanced", value: "balanced" }, { label: "Challenge me", value: "challenging" }] },
];

const TAG_QUEST = { phonebed: "nophonebed", social: "nosocial", water: "water", sugar: "nosugar", late: "bed11", deep: "deepwork", read: "read20", cook: "cook" };
const STAT_QUESTS = {
  str: ["move30", "pushups", "stretch"],
  vit: ["sleep8", "water", "bed11", "nosugar", "cook"],
  mnd: ["meditate", "outside", "read20", "journal", "learn"],
  foc: ["screenoff", "nosocial", "nophonebed", "deepwork"],
  bnd: ["together", "kind", "thanks"],
};
export const AREA_STAT = { body: "str", sleep: "vit", food: "vit", mind: "mnd", grow: "mnd", focus: "foc", us: "bnd" };
const QUEST_STAT = Object.fromEntries(QUESTS.map((q) => [q.key, ["nophonebed"].includes(q.key) ? "foc" : AREA_STAT[q.area]]));
export const questStat = (key) => QUEST_STAT[key];

const OBSTACLE_TIPS = {
  time: "Short on time? Every quest is small on purpose. Stack them onto things you already do — water with breakfast, a walk after dinner.",
  motivation: "Motivation comes and goes; the ring doesn't lie. On low days, do the smallest version of each quest. It still counts.",
  start: "You don't need to work it out — your plan below is built from your answers. Just do today's quests.",
  tired: "Tired days usually start the night before. Your plan protects your sleep first; energy for the rest follows.",
};

export const scoreAnswers = (answers) => {
  const totals = {}, max = {}, tags = new Set();
  for (const q of QUESTIONS) {
    if (q.setting) continue;
    max[q.stat] = (max[q.stat] || 0) + 3;
    const opt = q.options.find((o) => o.label === answers[q.id]);
    if (!opt) continue;
    totals[q.stat] = (totals[q.stat] || 0) + opt.pts;
    if (opt.tag) tags.add(opt.tag);
  }
  const stats = Object.fromEntries(STATS.map((s) => [s.id, Math.max(8, Math.min(95, Math.round(((totals[s.id] || 0) / (max[s.id] || 1)) * 100)))]));
  return { stats, tags };
};

const setting = (answers, id, fallback) => {
  const q = QUESTIONS.find((x) => x.id === id);
  return q.options.find((o) => o.label === answers[id])?.value || fallback;
};

export const buildAssessment = (answers) => {
  const { stats, tags } = scoreAnswers(answers);
  const goal = setting(answers, "goal", "vit");
  const difficulty = setting(answers, "difficulty", "balanced");
  const minutes = Number(setting(answers, "minutes", "20"));
  const obstacle = setting(answers, "obstacle", "start");
  const sorted = [...STATS].sort((a, b) => stats[a.id] - stats[b.id]);
  const strengths = [...sorted].reverse().filter((s) => stats[s.id] >= 60).slice(0, 2);
  const blind = sorted.filter((s) => stats[s.id] < 60).slice(0, 2);
  const focusFirst = stats[goal] < 70 ? statById[goal] : sorted[0];
  const top = [...sorted].reverse()[0];

  // Pick quests: answers that point at a specific habit first, then goal and weakest stats.
  let count = { gentle: 3, balanced: 4, challenging: 5 }[difficulty];
  if (minutes <= 10) count = Math.min(count, 3);
  const low = sorted.map((s) => s.id).filter((id) => id !== goal);
  const sequence = [goal, low[0], low[1], goal, low[0], low[2], low[1], low[3]];
  const picked = [];
  const tagged = [...tags].map((t) => TAG_QUEST[t]);
  for (const stat of sequence) {
    if (picked.length >= count) break;
    const options = STAT_QUESTS[stat].filter((k) => !picked.includes(k));
    const pick = options.find((k) => tagged.includes(k)) || options[0];
    if (pick) picked.push(pick);
  }

  // Targets tuned to difficulty and time.
  const d = difficulty;
  const waterNow = answers.water;
  const targets = {
    move30: minutes <= 10 ? 15 : { gentle: 20, balanced: 30, challenging: 45 }[d],
    sleep8: d === "gentle" ? 7 : 8,
    water: waterNow === "Under 4 glasses" ? 6 : waterNow === "4 to 6 glasses" ? 7 : 8,
    screenoff: { gentle: 30, balanced: 60, challenging: 120 }[d],
    read20: minutes <= 10 ? 10 : { gentle: 10, balanced: 20, challenging: 30 }[d],
  };

  return {
    stats, goal, difficulty, minutes, obstacle, picked, targets,
    strengths, blind, focusFirst, cls: top.cls, topStat: top,
    obstacleTip: OBSTACLE_TIPS[obstacle],
    overall: Math.round(Object.values(stats).reduce((a, b) => a + b, 0) / 5),
  };
};

// Current stats: the starting point plus one point for every time a quest of that stat was done.
export const currentStats = (journey, habitsById, questStatOf) => {
  const base = journey?.assessment?.stats || { str: 30, vit: 30, mnd: 30, foc: 30, bnd: 30 };
  const gain = { str: 0, vit: 0, mnd: 0, foc: 0, bnd: 0 };
  for (const [hid, n] of Object.entries(journey?.quest_done || {})) {
    const stat = questStatOf(habitsById[hid]);
    if (stat) gain[stat] += n;
  }
  return Object.fromEntries(STATS.map((s) => [s.id, { value: Math.min(100, base[s.id] + gain[s.id]), gain: Math.min(100 - base[s.id], gain[s.id]) }]));
};
