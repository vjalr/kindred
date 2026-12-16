import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { STATS } from "@/lib/assessment";
import { AREA_STAT } from "@/lib/assessment";
import { QUESTS, matchHabit } from "@/lib/quests";
import { buzz, celebrate } from "@/lib/fx";

// Which stat a habit trains (null for custom habits outside the quest library).
export const statOfHabit = (habit) => {
  if (!habit) return null;
  const q = QUESTS.find((x) => matchHabit([habit], x));
  if (!q) return null;
  return q.key === "nophonebed" ? "foc" : AREA_STAT[q.area];
};

// The RPG "system window" frame: glowing border with corner brackets.
export const SystemFrame = ({ title, right, children, className = "", testid }) => (
  <section data-testid={testid} className={`relative rounded-[22px] p-5 border border-[color-mix(in_srgb,var(--violet)_55%,transparent)] bg-[linear-gradient(180deg,color-mix(in_srgb,var(--violet)_14%,var(--card)),var(--card))] shadow-[0_0_0_1px_color-mix(in_srgb,var(--violet)_15%,transparent),0_0_32px_color-mix(in_srgb,var(--violet)_22%,transparent)] ${className}`}>
    {["top-1.5 left-1.5 border-t-2 border-l-2 rounded-tl-lg", "top-1.5 right-1.5 border-t-2 border-r-2 rounded-tr-lg", "bottom-1.5 left-1.5 border-b-2 border-l-2 rounded-bl-lg", "bottom-1.5 right-1.5 border-b-2 border-r-2 rounded-br-lg"].map((c) => (
      <span key={c} aria-hidden className={`absolute w-4 h-4 border-[var(--violet)] ${c}`} />
    ))}
    {title && (
      <div className="flex items-center justify-between mb-4">
        <p className="font-display text-lg font-bold tracking-wider flex items-center gap-2 text-[var(--violet)]">
          <span className="w-2 h-2 rounded-full bg-[var(--violet)] shadow-[0_0_8px_var(--violet)]" />{title}
        </p>
        {right}
      </div>
    )}
    {children}
  </section>
);

export const StatBars = ({ stats, animate = true }) => {
  const [shown, setShown] = useState(!animate);
  useEffect(() => { if (animate) { const t = setTimeout(() => setShown(true), 80); return () => clearTimeout(t); } }, [animate]);
  return (
    <div className="space-y-3" data-testid="stat-bars">
      {STATS.map((s) => {
        const v = typeof stats[s.id] === "number" ? stats[s.id] : stats[s.id]?.value ?? 0;
        const gain = typeof stats[s.id] === "number" ? 0 : stats[s.id]?.gain || 0;
        return (
          <div key={s.id} className="grid grid-cols-[3.2rem_1fr_3.6rem] items-center gap-3" data-testid={`stat-${s.id}`}>
            <span className="font-display font-bold tracking-wider" style={{ color: s.color }}>{s.short}</span>
            <span className="h-2.5 rounded-full bg-[var(--soft)] overflow-hidden">
              <span className="block h-full rounded-full" style={{ width: shown ? `${v}%` : "0%", background: s.color, boxShadow: `0 0 10px ${s.color}`, transition: "width 900ms cubic-bezier(.2,.8,.2,1)" }} />
            </span>
            <span className="font-display font-bold text-right tabular">{v}{gain > 0 && <span className="text-xs text-[var(--sage)] ml-1">+{gain}</span>}</span>
          </div>
        );
      })}
    </div>
  );
};

// Full-screen moment when the level or rank goes up.
export const LevelUpOverlay = ({ event, onClose }) => {
  useEffect(() => { if (event) { celebrate(); buzz([30, 60, 30, 60, 120]); } }, [event]);
  if (!event) return null;
  const rank = event.type === "rank";
  return createPortal(
    <div className="fixed inset-0 z-[90] grid place-items-center px-8 fade-in" data-testid="level-up" onClick={onClose}
      style={{ background: "radial-gradient(circle at 50% 42%, rgba(98, 70, 210, 0.62), rgba(10, 8, 24, 0.97) 60%)", backdropFilter: "blur(10px)", WebkitBackdropFilter: "blur(10px)" }}>
      <div aria-hidden className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute left-1/2 top-[42%] w-[160vmax] h-[160vmax] -translate-x-1/2 -translate-y-1/2 level-rays" />
      </div>
      <div className="relative text-center pop">
        <p className="font-display text-xl font-bold tracking-[0.12em] text-[#C9B8FF]">{rank ? "Rank up" : "Level up"}</p>
        <p className="mt-3 font-display text-[120px] leading-none font-bold text-white" style={{ textShadow: "0 0 40px var(--violet)" }}>{rank ? event.letter : event.level}</p>
        <p className="mt-3 font-display text-2xl font-bold text-white">{rank ? `${event.name} rank` : `Level ${event.level}`}</p>
        <p className="mt-2 text-white/75">{rank ? `${event.won} good days. You earned this.` : "Your quests are paying off."}</p>
        <button data-testid="level-up-close" onClick={onClose} className="press mt-8 h-14 px-10 rounded-2xl bg-[var(--terra)] text-white font-display text-lg font-bold shadow-[0_8px_30px_var(--glow)]">Continue</button>
      </div>
    </div>,
    document.body,
  );
};
