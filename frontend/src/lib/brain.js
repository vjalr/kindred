// Brain games: every question is multiple choice { prompt, options, answer, explain, memorize? }.
const rnd = (n) => Math.floor(Math.random() * n);
const pick = (a) => a[rnd(a.length)];
export const shuffle = (a) => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = rnd(i + 1); [b[i], b[j]] = [b[j], b[i]]; } return b; };
const withOptions = (answer, distractors) => {
  const uniq = [...new Set(distractors.map(String).filter((d) => d !== String(answer)))].slice(0, 3);
  return shuffle([String(answer), ...uniq]);
};
const near = (n, spread = 5) => {
  const out = new Set();
  while (out.size < 3) { const d = n + (rnd(spread * 2 + 1) - spread); if (d !== n && d >= 0) out.add(d); }
  return [...out];
};

// ---------- Riddles ----------
const RIDDLES = [
  ["What has keys but can't open locks?", "A piano", ["A map", "A clock", "A door"]],
  ["What gets wetter the more it dries?", "A towel", ["A sponge", "Rain", "Soap"]],
  ["What has hands but can't clap?", "A clock", ["A glove", "A tree", "A statue"]],
  ["What can travel around the world while staying in a corner?", "A stamp", ["A spider", "A shadow", "A coin"]],
  ["The more you take, the more you leave behind. What are they?", "Footsteps", ["Photos", "Breaths", "Memories"]],
  ["What has a neck but no head?", "A bottle", ["A shirt", "A guitar", "A giraffe toy"]],
  ["What goes up but never comes down?", "Your age", ["A balloon", "Smoke", "A kite"]],
  ["What has one eye but cannot see?", "A needle", ["A storm", "A potato", "A cyclops"]],
  ["What can you catch but not throw?", "A cold", ["A ball", "A fish", "A bus"]],
  ["What is full of holes but still holds water?", "A sponge", ["A net", "A sieve", "A bucket"]],
  ["What has many teeth but can't bite?", "A comb", ["A saw", "A zip", "A shark toy"]],
  ["What belongs to you, but others use it more than you do?", "Your name", ["Your phone", "Your car", "Your house"]],
  ["What has a head and a tail but no body?", "A coin", ["A snake", "A comet", "A kite"]],
  ["What runs but never walks, has a mouth but never talks?", "A river", ["A clock", "A tap", "The wind"]],
  ["What can you break without touching it?", "A promise", ["Glass", "An egg", "A record"]],
  ["What comes once in a minute, twice in a moment, and never in a thousand years?", "The letter M", ["The letter E", "A second", "Time"]],
  ["I'm tall when I'm young and short when I'm old. What am I?", "A candle", ["A tree", "A pencil", "A shadow"]],
  ["What month has 28 days?", "All of them", ["February", "None", "Only leap years"]],
  ["If you have it, you want to share it. If you share it, you don't have it. What is it?", "A secret", ["Money", "Food", "Love"]],
  ["What has legs but doesn't walk?", "A table", ["A snake", "A fish", "A worm"]],
  ["Forward I'm heavy, backward I'm not. What am I?", "Ton", ["Rock", "Lead", "Load"]],
  ["What can fill a room but takes up no space?", "Light", ["Air", "Water", "Sand"]],
  ["What has cities but no houses, forests but no trees, water but no fish?", "A map", ["A desert", "A dream", "A painting"]],
  ["What gets bigger the more you take away from it?", "A hole", ["A debt", "A shadow", "A pile"]],
  ["What word is spelled wrong in every dictionary?", "Wrong", ["Dictionary", "Spelling", "Mistake"]],
  ["What has to be broken before you can use it?", "An egg", ["A promise", "A seal", "A record"]],
  ["What invention lets you look right through a wall?", "A window", ["X-ray", "A mirror", "A camera"]],
  ["Which weighs more: a kilo of feathers or a kilo of bricks?", "Same weight", ["Bricks", "Feathers", "Depends on size"]],
  ["A rooster lays an egg on a sloped roof. Which side does it roll?", "Roosters don't lay eggs", ["Left", "Right", "It stays"]],
  ["How many times can you subtract 5 from 25?", "Once", ["Five times", "Four times", "Twice"]],
];
const riddle = (used) => {
  const pool = RIDDLES.filter((r) => !used.has(r[0]));
  const [q, a, wrong] = pool.length ? pick(pool) : pick(RIDDLES);
  used.add(q);
  return { prompt: q, options: withOptions(a, wrong), answer: a };
};

// ---------- Quick maths ----------
const maths = (_, level) => {
  const kind = pick(level < 2 ? ["+", "-", "x"] : ["+", "-", "x", "/", "%", "mix"]);
  let prompt, a;
  if (kind === "+") { const x = 12 + rnd(70 * level), y = 9 + rnd(60 * level); prompt = `${x} + ${y}`; a = x + y; }
  else if (kind === "-") { const x = 40 + rnd(90 * level), y = 7 + rnd(x - 10); prompt = `${x} − ${y}`; a = x - y; }
  else if (kind === "x") { const x = 3 + rnd(9 + level * 3), y = 3 + rnd(9); prompt = `${x} × ${y}`; a = x * y; }
  else if (kind === "/") { const y = 3 + rnd(10), a0 = 4 + rnd(12); prompt = `${y * a0} ÷ ${y}`; a = a0; }
  else if (kind === "%") { const p = pick([10, 20, 25, 50, 15]), base = pick([40, 60, 80, 120, 200, 240, 360]); prompt = `${p}% of ${base}`; a = (p * base) / 100; }
  else { const x = 2 + rnd(8), y = 2 + rnd(8), z = 2 + rnd(15); prompt = `${x} × ${y} + ${z}`; a = x * y + z; }
  return { prompt: `${prompt} = ?`, options: withOptions(a, near(a, a > 50 ? 10 : 4)), answer: String(a), big: true };
};

// ---------- Number patterns ----------
const PATTERNS = [
  () => { const s = 2 + rnd(9), d = 2 + rnd(8); const seq = Array.from({ length: 5 }, (_, i) => s + i * d); return [seq, `Add ${d} each time`]; },
  () => { const s = 1 + rnd(4), r = pick([2, 3]); const seq = Array.from({ length: 5 }, (_, i) => s * r ** i); return [seq, `Multiply by ${r}`]; },
  () => { const s = 1 + rnd(5); const seq = Array.from({ length: 5 }, (_, i) => (s + i) ** 2); return [seq, "Square numbers"]; },
  () => { let a = 1 + rnd(3), b = a + 1 + rnd(2); const seq = [a, b]; while (seq.length < 6) { const c = a + b; seq.push(c); a = b; b = c; } return [seq, "Add the two numbers before"]; },
  () => { const s = 2 + rnd(10); const seq = [s]; for (let i = 1; i < 5; i++) seq.push(seq[i - 1] + i); return [seq, "Add 1, then 2, then 3…"]; },
  () => { const s = 50 + rnd(50), d = 3 + rnd(7); const seq = Array.from({ length: 5 }, (_, i) => s - i * d); return [seq, `Subtract ${d} each time`]; },
  () => { const s = 1 + rnd(4); const seq = Array.from({ length: 5 }, (_, i) => (s + i) ** 3); return [seq, "Cube numbers"]; },
  () => { const s = 2 + rnd(5), u = 3 + rnd(4), v = 1 + rnd(2); const seq = [s]; for (let i = 1; i < 6; i++) seq.push(seq[i - 1] + (i % 2 ? u : -v)); return [seq, `Add ${u}, subtract ${v}, repeat`]; },
];
const pattern = (_, level) => {
  const pool = level < 2 ? PATTERNS.slice(0, 3).concat(PATTERNS[5]) : PATTERNS;
  const [seq, rule] = pick(pool)();
  const a = seq[seq.length - 1];
  return { prompt: `${seq.slice(0, -1).join(",  ")},  ?`, options: withOptions(a, near(a, Math.max(3, Math.round(a * 0.15)))), answer: String(a), explain: rule, big: true };
};

// ---------- Odd one out ----------
const ODD = [
  [["Mango", "Banana", "Carrot", "Guava"], "Carrot", "The others are fruits"],
  [["Tiger", "Lion", "Leopard", "Wolf"], "Wolf", "The others are big cats"],
  [["Mercury", "Venus", "Moon", "Mars"], "Moon", "The others are planets"],
  [["Violin", "Guitar", "Cello", "Flute"], "Flute", "The others have strings"],
  [["Square", "Triangle", "Circle", "Rectangle"], "Circle", "The others have straight sides"],
  [["Paris", "Rome", "Madrid", "Sydney"], "Sydney", "The others are capital cities in Europe"],
  [["Eagle", "Penguin", "Parrot", "Sparrow"], "Penguin", "The others can fly"],
  [["2", "3", "5", "9"], "9", "The others are prime numbers"],
  [["Whale", "Shark", "Dolphin", "Seal"], "Shark", "The others are mammals"],
  [["Rose", "Tulip", "Daisy", "Oak"], "Oak", "The others are flowers"],
  [["Rugby", "Football", "Chess", "Hockey"], "Chess", "The others are played on a field"],
  [["Oxygen", "Hydrogen", "Water", "Nitrogen"], "Water", "The others are elements"],
  [["Monday", "Friday", "Sunday", "January"], "January", "The others are days"],
  [["Pancakes", "Cereal", "Toast", "Steak"], "Steak", "The others are usually breakfast"],
  [["Red", "Blue", "Yellow", "Green"], "Green", "The others are primary colours (paint)"],
  [["Kilogram", "Metre", "Litre", "Celsius"], "Celsius", "The others measure amounts; Celsius measures temperature"],
  [["Copper", "Iron", "Gold", "Plastic"], "Plastic", "The others are metals"],
  [["16", "25", "36", "48"], "48", "The others are square numbers"],
  [["Ant", "Bee", "Spider", "Butterfly"], "Spider", "The others are insects (6 legs); spiders have 8"],
  [["Kaveri", "Ganga", "Yamuna", "Himalaya"], "Himalaya", "The others are rivers"],
  [["Car", "Bus", "Train", "Bicycle"], "Bicycle", "The others have engines"],
  [["Heart", "Lungs", "Liver", "Elbow"], "Elbow", "The others are organs"],
  [["Pen", "Pencil", "Crayon", "Eraser"], "Eraser", "The others are for writing or drawing"],
  [["Cow", "Goat", "Buffalo", "Hen"], "Hen", "The others are mammals that give milk"],
  [["Christmas", "New Year", "Halloween", "Tuesday"], "Tuesday", "The others are celebrations"],
  [["Telescope", "Microscope", "Binoculars", "Stethoscope"], "Stethoscope", "The others help you see"],
  [["11", "13", "17", "21"], "21", "The others are prime numbers"],
  [["Facebook", "Instagram", "WhatsApp", "Google Maps"], "Google Maps", "The others are owned by Meta"],
  [["Snow", "Ice", "Steam", "Glacier"], "Steam", "The others are frozen water"],
  [["Hexagon", "Octagon", "Pentagon", "Cube"], "Cube", "The others are flat shapes"],
];
const odd = (used) => {
  const pool = ODD.filter((o) => !used.has(o[1]));
  const [items, a, why] = pool.length ? pick(pool) : pick(ODD);
  used.add(a);
  return { prompt: "Which is the odd one out?", options: shuffle(items), answer: a, explain: why };
};

// ---------- Memory ----------
const EMO = ["🍎", "🚗", "🐘", "⭐", "🎈", "🌵", "🍕", "🐟", "🎸", "🌙", "🔑", "🦋", "⚽", "🍦", "🚀", "🌻", "🐢", "📚", "☕", "🎁"];
const memory = (_, level) => {
  const n = 4 + Math.min(3, level);
  const items = shuffle(EMO).slice(0, n);
  const ask = pick(["pos", "missing", "pos"]);
  if (ask === "pos") {
    const k = rnd(n);
    const ord = ["1st", "2nd", "3rd", "4th", "5th", "6th", "7th"][k];
    return { prompt: `Which one was ${ord}?`, options: withOptions(items[k], shuffle(items.filter((_, i) => i !== k))), answer: items[k], memorize: items, emoji: true };
  }
  const missing = shuffle(EMO.filter((e) => !items.includes(e)))[0];
  return { prompt: "Which one was NOT shown?", options: withOptions(missing, shuffle(items)), answer: missing, memorize: items, emoji: true };
};

// ---------- General knowledge ----------
const GK = [
  ["What is the capital of France?", "Paris", ["Lyon", "Marseille", "Nice"]],
  ["What is the capital of Australia?", "Canberra", ["Sydney", "Melbourne", "Perth"]],
  ["What is the capital of Canada?", "Ottawa", ["Toronto", "Vancouver", "Montreal"]],
  ["Which is the largest planet in our solar system?", "Jupiter", ["Saturn", "Earth", "Neptune"]],
  ["Which planet is called the Red Planet?", "Mars", ["Venus", "Jupiter", "Mercury"]],
  ["Who painted the Mona Lisa?", "Leonardo da Vinci", ["Michelangelo", "Picasso", "Van Gogh"]],
  ["Who wrote Romeo and Juliet?", "William Shakespeare", ["Charles Dickens", "Jane Austen", "Mark Twain"]],
  ["In which city is the Eiffel Tower?", "Paris", ["London", "Rome", "Berlin"]],
  ["Who was the first person to walk on the Moon?", "Neil Armstrong", ["Buzz Aldrin", "Yuri Gagarin", "Michael Collins"]],
  ["At what temperature does water boil at sea level?", "100 °C", ["90 °C", "80 °C", "120 °C"]],
  ["How many continents are there?", "7", ["5", "6", "8"]],
  ["What is the hardest natural substance?", "Diamond", ["Iron", "Granite", "Gold"]],
  ["What is the smallest prime number?", "2", ["1", "3", "0"]],
  ["What is the currency of Japan?", "Yen", ["Yuan", "Won", "Ringgit"]],
  ["Which is the largest ocean?", "Pacific", ["Atlantic", "Indian", "Arctic"]],
  ["How many bones does an adult human have?", "206", ["196", "216", "256"]],
  ["How many chambers does the human heart have?", "4", ["2", "3", "6"]],
  ["Which is the longest river in the world?", "Nile", ["Amazon", "Yangtze", "Mississippi"]],
  ["Which is the largest desert in the world (hot or cold)?", "Antarctica", ["Sahara", "Gobi", "Arabian"]],
  ["Which country has the most people?", "India", ["China", "USA", "Indonesia"]],
  ["In which year did World War II end?", "1945", ["1918", "1939", "1950"]],
  ["Which country gave the Statue of Liberty to the USA?", "France", ["UK", "Spain", "Italy"]],
  ["How many players does a football (soccer) team have on the field?", "11", ["9", "10", "12"]],
  ["Which country won the 2022 FIFA World Cup?", "Argentina", ["France", "Brazil", "Germany"]],
  ["How often are the Summer Olympic Games held?", "Every 4 years", ["Every 2 years", "Every 3 years", "Every 5 years"]],
  ["What is the largest animal on Earth?", "Blue whale", ["Elephant", "Giraffe", "Whale shark"]],
  ["What is the fastest land animal?", "Cheetah", ["Lion", "Horse", "Leopard"]],
  ["What gas do plants take in from the air?", "Carbon dioxide", ["Oxygen", "Nitrogen", "Hydrogen"]],
  ["What is H₂O better known as?", "Water", ["Salt", "Hydrogen", "Air"]],
  ["How many pieces does each player start with in chess?", "16", ["12", "14", "20"]],
  ["Which is the highest mountain in the world?", "Mount Everest", ["K2", "Kangchenjunga", "Mont Blanc"]],
  ["Who invented the telephone?", "Alexander Graham Bell", ["Thomas Edison", "Nikola Tesla", "Marconi"]],
  ["Which vitamin does sunlight help your body make?", "Vitamin D", ["Vitamin C", "Vitamin A", "Vitamin B12"]],
  ["Which country is famous for the sauna and has over 180,000 lakes?", "Finland", ["Sweden", "Norway", "Canada"]],
  ["What is the tallest building in the world?", "Burj Khalifa", ["Shanghai Tower", "Empire State Building", "Taipei 101"]],
  ["How many minutes are in a full day?", "1,440", ["1,240", "1,400", "2,400"]],
  ["Which language has the most native speakers?", "Mandarin Chinese", ["English", "Spanish", "Hindi"]],
  ["Who developed the theory of relativity?", "Albert Einstein", ["Isaac Newton", "Galileo", "Stephen Hawking"]],
  ["Which organ pumps blood around the body?", "Heart", ["Lungs", "Liver", "Kidneys"]],
  ["Which is the smallest country in the world?", "Vatican City", ["Monaco", "San Marino", "Malta"]],
];
const gk = (used) => {
  const pool = GK.filter((g) => !used.has(g[0]));
  const [q, a, wrong] = pool.length ? pick(pool) : pick(GK);
  used.add(q);
  return { prompt: q, options: withOptions(a, wrong), answer: a };
};

export const BRAIN_MODES = [
  { id: "mix", title: "Mix it up", emoji: "🎲", blurb: "A bit of everything" },
  { id: "riddles", title: "Riddles", emoji: "🤔", blurb: `${RIDDLES.length} classic riddles`, make: riddle },
  { id: "maths", title: "Quick maths", emoji: "➗", blurb: "Mental maths against the clock", make: maths },
  { id: "patterns", title: "Number patterns", emoji: "🔢", blurb: "What comes next?", make: pattern },
  { id: "odd", title: "Odd one out", emoji: "🧩", blurb: "Spot the one that doesn't belong", make: odd },
  { id: "memory", title: "Memory", emoji: "🧠", blurb: "Remember the emoji", make: memory },
  { id: "gk", title: "General knowledge", emoji: "🌏", blurb: "World, science, sport & more", make: gk },
];

export const makeQuestion = (modeId, used, level = 1) => {
  const real = BRAIN_MODES.filter((m) => m.make);
  const mode = modeId === "mix" ? pick(real) : real.find((m) => m.id === modeId);
  return { ...mode.make(used, level), mode: mode.id, modeTitle: mode.title };
};
