import { Flame } from "lucide-react";
import { useCouple } from "@/lib/CoupleContext";
import { progress } from "@/lib/api";
import { colorOf, othersOf } from "@/lib/people";

const Ring = ({ pct, color, size = 76 }) => {
  const r = size / 2 - 8, c = 2 * Math.PI * r;
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90">
      <circle cx={size / 2} cy={size / 2} r={r} stroke="var(--soft)" strokeWidth="8" fill="none" />
      <circle cx={size / 2} cy={size / 2} r={r} stroke={color} strokeWidth="8" fill="none" strokeLinecap="round"
        strokeDasharray={c} strokeDashoffset={c * (1 - pct)} style={{ transition: "stroke-dashoffset 700ms cubic-bezier(.2,.8,.2,1)" }} />
    </svg>
  );
};

const PersonCard = ({ person, isMe, compact }) => {
  const { state } = useCouple();
  const { done, total } = progress(state, person);
  const pct = total ? done / total : 0;
  const streak = state.streaks[person] || 0;
  const all = total > 0 && done === total;
  const size = compact ? 64 : 76;
  return (
    <div data-testid={`today-card-${person}`}
      className={`rounded-3xl p-4 border ${compact ? "shrink-0 w-[150px]" : "flex-1 min-w-0"} ${isMe ? "bg-[var(--card)] shadow-md border-[var(--line)]" : "bg-[var(--card-60)] border-transparent"}`}>
      <p className="text-xs font-semibold uppercase tracking-wider text-[var(--muted)]">{isMe ? "You" : "Them"}</p>
      <p className="font-display text-lg font-bold truncate" data-testid={`today-name-${person}`}>{state.names[person]}</p>
      <div className="relative my-3" style={{ width: size, height: size }}>
        <Ring pct={pct} color={colorOf(state, person)} size={size} />
        <span key={done} className="pop absolute inset-0 grid place-items-center font-display font-bold text-lg" data-testid={`today-progress-${person}`}>
          {all ? "🎉" : `${done}/${total}`}
        </span>
      </div>
      <span data-testid={`streak-${person}`} className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-sm font-bold ${streak ? "bg-[var(--warn-bg)] text-[var(--warn-text)]" : "bg-[var(--soft)] text-[var(--muted)]"}`}>
        <Flame className={`w-4 h-4 ${streak ? "text-[var(--gold)] fill-[var(--gold)]" : ""}`} /> {streak} day{streak === 1 ? "" : "s"}
      </span>
    </div>
  );
};

export const TodayCompare = () => {
  const { state, me } = useCouple();
  const others = othersOf(state, me);
  const compact = others.length > 1;
  return (
    <section className="rise" style={{ animationDelay: "60ms" }}>
      <div className={compact ? "flex gap-3 overflow-x-auto no-scrollbar -mx-5 px-5 pb-1" : "flex gap-3"}>
        <PersonCard person={me} isMe compact={compact} />
        {others.map((p) => <PersonCard key={p} person={p} compact={compact} />)}
      </div>
      <p className="mt-2 text-xs text-[var(--muted)] px-1">A day counts toward your streak when at least half your habits are done.</p>
    </section>
  );
};
