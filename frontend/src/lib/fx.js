// Small "feel good" effects: haptics and confetti.
import confetti from "canvas-confetti";

const reduced = () => typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

// Vibration works on Android phones; iPhones ignore it silently.
export const buzz = (pattern = 12) => {
  try { if (navigator.vibrate) navigator.vibrate(pattern); } catch { /* not supported */ }
};

const COLORS = ["#F2753A", "#FFB25C", "#FFC24A", "#9D7BFF", "#3DD9A0", "#5AA9FF"];

// A small burst from a point on screen (e.g. the button that was tapped).
export const sparkle = (el) => {
  if (reduced()) return;
  let origin = { x: 0.5, y: 0.6 };
  if (el?.getBoundingClientRect) {
    const r = el.getBoundingClientRect();
    origin = { x: (r.left + r.width / 2) / window.innerWidth, y: (r.top + r.height / 2) / window.innerHeight };
  }
  confetti({ particleCount: 28, spread: 60, startVelocity: 26, gravity: 1.1, ticks: 120, scalar: 0.8, origin, colors: COLORS, disableForReducedMotion: true });
};

// The big celebration: goal reached, workout finished, round won.
export const celebrate = () => {
  if (reduced()) return;
  buzz([20, 40, 20, 40, 60]);
  const end = Date.now() + 900;
  const frame = () => {
    confetti({ particleCount: 5, angle: 60, spread: 70, origin: { x: 0, y: 0.75 }, colors: COLORS, disableForReducedMotion: true });
    confetti({ particleCount: 5, angle: 120, spread: 70, origin: { x: 1, y: 0.75 }, colors: COLORS, disableForReducedMotion: true });
    if (Date.now() < end) requestAnimationFrame(frame);
  };
  frame();
};
