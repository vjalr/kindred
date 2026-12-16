// The 66-day journey: life areas, the quest library, ranks and milestones.
export const JOURNEY_DAYS = 66;
export const QUEST_XP = 10;
export const PERFECT_BONUS = 25;
export const MILESTONES = [
  { day: 7, title: "First week", note: "The hardest part is behind you." },
  { day: 21, title: "Three weeks", note: "It's starting to feel normal." },
  { day: 33, title: "Halfway", note: "Half of the way to automatic." },
  { day: 50, title: "Fifty days", note: "Most people never get here." },
  { day: 66, title: "Reset complete", note: "This is who you are now." },
];
export const RANKS = [
  { letter: "E", name: "Rookie", from: 0 },
  { letter: "D", name: "Starter", from: 7 },
  { letter: "C", name: "Steady", from: 21 },
  { letter: "B", name: "Strong", from: 33 },
  { letter: "A", name: "Elite", from: 50 },
  { letter: "S", name: "Legend", from: 66 },
];
export const nextRank = (won) => RANKS.find((r) => r.from > won) || null;

export const AREAS = [
  { id: "body", emoji: "💪", label: "Body", hint: "Move more, feel stronger" },
  { id: "sleep", emoji: "🌙", label: "Sleep", hint: "Rest and wake up fresh" },
  { id: "mind", emoji: "🧘", label: "Mind", hint: "Calm, less stress" },
  { id: "focus", emoji: "🎯", label: "Focus", hint: "Less scrolling, more doing" },
  { id: "food", emoji: "🥗", label: "Food", hint: "Eat better, drink water" },
  { id: "us", emoji: "❤️", label: "Us", hint: "Closer as a couple" },
  { id: "grow", emoji: "📚", label: "Grow", hint: "Learn and create" },
];

// habit: how the quest is tracked. defaultId reuses the app's built-in habit when the person has it.
const amount = (unit, goal, step, mode = "min") => ({ type: "amount", unit, goal, step, mode });
const check = { type: "check" };
export const QUESTS = [
  { key: "move30", area: "body", emoji: "🏃", name: "Walk / exercise", short: "Move 30 minutes", defaultId: "walk", habit: amount("mins", 30, 5) },
  { key: "stretch", area: "body", emoji: "🤸", name: "Stretch 10 minutes", habit: check },
  { key: "pushups", area: "body", emoji: "💪", name: "20 push-ups or squats", habit: check },
  { key: "sleep8", area: "sleep", emoji: "😴", name: "Sleep", short: "Sleep 7–8 hours", defaultId: "sleep", habit: amount("hours", 8, 0.5) },
  { key: "bed11", area: "sleep", emoji: "🛏️", name: "In bed by 11 pm", habit: check },
  { key: "nophonebed", area: "sleep", emoji: "📵", name: "No phone in bed", habit: check },
  { key: "meditate", area: "mind", emoji: "🧘", name: "Meditate 10 minutes", habit: check },
  { key: "journal", area: "mind", emoji: "✍️", name: "Write 3 lines in a journal", habit: check },
  { key: "outside", area: "mind", emoji: "🌤️", name: "15 minutes outside", habit: check },
  { key: "screenoff", area: "focus", emoji: "🔕", name: "Screen-off time", short: "1 hour screen-free", defaultId: "screen", habit: amount("mins", 60, 15) },
  { key: "deepwork", area: "focus", emoji: "🎯", name: "1 hour of focused work", habit: check },
  { key: "nosocial", area: "focus", emoji: "🚫", name: "No social media before noon", habit: check },
  { key: "water", area: "food", emoji: "💧", name: "Drink water", short: "Drink 8 glasses of water", defaultId: "water", habit: amount("glasses", 8, 1) },
  { key: "cook", area: "food", emoji: "🍳", name: "Cook a healthy meal", habit: check },
  { key: "nosugar", area: "food", emoji: "🥤", name: "No sugary drinks", habit: check },
  { key: "together", area: "us", emoji: "💬", name: "15 minutes together, phones away", habit: check },
  { key: "kind", area: "us", emoji: "🎁", name: "Do one kind thing for my partner", habit: check },
  { key: "thanks", area: "us", emoji: "🙏", name: "Say thank you for something", habit: check },
  { key: "read20", area: "grow", emoji: "📖", name: "Read", short: "Read 20 minutes", defaultId: "read", habit: amount("mins", 20, 5) },
  { key: "learn", area: "grow", emoji: "🧠", name: "Learn something new for 15 minutes", habit: check },
  { key: "language", area: "grow", emoji: "🗣️", name: "Practise a language for 10 minutes", habit: check },
];

// Find the person's habit that matches a quest, if they already have one.
export const matchHabit = (habits, q) =>
  habits.find((h) => (q.defaultId && h.id === q.defaultId) || h.name.trim().toLowerCase() === q.name.toLowerCase());

export const questLook = (habit) => {
  const q = QUESTS.find((x) => (x.defaultId && x.defaultId === habit.id) || x.name.toLowerCase() === habit.name.trim().toLowerCase());
  return { emoji: q?.emoji || "✨", area: q?.area || null };
};
