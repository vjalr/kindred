// Light / dark / follow-the-phone theme, remembered on this device.
const KEY = "kindred_theme";

export const getThemePref = () => {
  try { return localStorage.getItem(KEY) || "dark"; } catch { return "dark"; }
};

const isDark = (pref) => pref === "dark" || (pref === "system" && window.matchMedia?.("(prefers-color-scheme: dark)").matches);

export const applyTheme = (pref = getThemePref()) => {
  const dark = isDark(pref);
  document.documentElement.classList.toggle("dark", dark);
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute("content", dark ? "#14112B" : "#F5F3FA");
};

export const setThemePref = (pref) => {
  try { localStorage.setItem(KEY, pref); } catch { /* storage blocked */ }
  applyTheme(pref);
};

export const watchSystemTheme = () => {
  const mq = window.matchMedia?.("(prefers-color-scheme: dark)");
  const onChange = () => { if (getThemePref() === "system") applyTheme("system"); };
  mq?.addEventListener?.("change", onChange);
  return () => mq?.removeEventListener?.("change", onChange);
};
