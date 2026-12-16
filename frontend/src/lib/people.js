// Helpers for the people in a space (2 to 6 members).
export const MAX_MEMBERS = 6;

const PALETTE = ["#F2753A", "#9D7BFF", "#3DD9A0", "#5AA9FF", "#FF8FB1", "#FFC24A"];

export const memberIds = (state) => (state?.members?.length ? state.members.map((m) => m.id) : ["me", "partner"]);

export const colorOf = (state, id) => {
  const i = memberIds(state).indexOf(id);
  return PALETTE[(i < 0 ? 0 : i) % PALETTE.length];
};

export const othersOf = (state, me) => memberIds(state).filter((p) => p !== me);

// "Alex", "Alex & Sam", "Alex, Sam & Mum"
export const joinNames = (names) =>
  names.length <= 1 ? names.join("") : `${names.slice(0, -1).join(", ")} & ${names[names.length - 1]}`;

export const othersLabel = (state, me) => {
  const others = othersOf(state, me);
  return others.length === 1 ? state.names[others[0]] : "everyone";
};
