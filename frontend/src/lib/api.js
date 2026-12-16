import axios from "axios";

export const api = axios.create({ baseURL: `${process.env.REACT_APP_BACKEND_URL || ""}/api` });

export const todayStr = () => {
  const d = new Date();
  const p = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
};

export const other = (p) => (p === "me" ? "partner" : "me");

export const errMsg = (e) => {
  const d = e?.response?.data?.detail;
  if (typeof d === "string") return d;
  if (Array.isArray(d) && d.length) return d.map((x) => x?.msg || "Invalid value").join(", ");
  return "Something went wrong, try again";
};

export const habitDone = (h, values) => {
  const v = values?.[h.id] || 0;
  if (h.type === "check") return v >= 1;
  return h.mode === "max" ? v > 0 && v <= h.goal : v >= h.goal;
};

export const fmt = (v) => (Number.isInteger(v) ? String(v) : Number(v).toFixed(1).replace(/\.0$/, ""));

export const shiftDate = (iso, days) => {
  const [y, m, d] = iso.split("-").map(Number);
  const dt = new Date(y, m - 1, d + days);
  const p = (n) => String(n).padStart(2, "0");
  return `${dt.getFullYear()}-${p(dt.getMonth() + 1)}-${p(dt.getDate())}`;
};

export const progress = (state, person) => {
  const habits = state.habits[person] || [];
  const values = state.today[person] || {};
  const done = habits.filter((h) => habitDone(h, values)).length;
  return { done, total: habits.length };
};
