import { useCouple } from "@/lib/CoupleContext";
import { colorOf, memberIds } from "@/lib/people";

// Picks one person in the space. Two people: a segmented switch; more: scrollable chips.
export const PersonPicker = ({ value, onChange, label = (p, name) => name, testid = "person", people, size = "md", className = "" }) => {
  const { state, me } = useCouple();
  const ids = people || memberIds(state);
  const tag = (p) => (p === me ? "mine" : p === "partner" || (ids.length === 2 && p !== me) ? "partner" : p);
  const h = size === "sm" ? "min-h-[36px] text-sm" : "min-h-[44px] text-sm";

  if (ids.length <= 2) {
    return (
      <div className={`grid p-1 rounded-2xl bg-[var(--soft)] ${className}`} style={{ gridTemplateColumns: `repeat(${ids.length}, 1fr)` }}>
        {ids.map((p) => (
          <button key={p} data-testid={`${testid}-${tag(p)}`} onClick={() => onChange(p)}
            className={`press ${h} rounded-xl font-semibold truncate px-2 ${value === p ? "bg-[var(--card)] shadow-sm" : "text-[var(--muted)]"}`}>
            {label(p, state.names[p])}
          </button>
        ))}
      </div>
    );
  }
  return (
    <div className={`flex gap-2 overflow-x-auto no-scrollbar -mx-1 px-1 pb-0.5 ${className}`}>
      {ids.map((p) => (
        <button key={p} data-testid={`${testid}-${tag(p)}`} onClick={() => onChange(p)}
          className={`press shrink-0 ${h} rounded-full px-4 font-semibold border-2 flex items-center gap-2 ${value === p ? "bg-[var(--inkbg)] text-white border-[var(--inkbg)]" : "bg-[var(--card)] border-[var(--line)]"}`}>
          <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ background: colorOf(state, p) }} />
          <span className="truncate max-w-[120px]">{label(p, state.names[p])}</span>
        </button>
      ))}
    </div>
  );
};
