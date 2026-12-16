import { useRef } from "react";
import { Minus, Plus, Droplet, Footprints, Moon, Utensils, MonitorOff, BookOpen, Sparkles, Trash2, Pencil, Check, Beef } from "lucide-react";
import { fmt, habitDone } from "@/lib/api";
import { buzz, sparkle } from "@/lib/fx";

const LOOK = {
  water: { icon: Droplet, color: "var(--water)" },
  walk: { icon: Footprints, color: "var(--terra)" },
  sleep: { icon: Moon, color: "#8C7BB8" },
  meal: { icon: Utensils, color: "#C98A2E" },
  screen: { icon: MonitorOff, color: "#5E7F6A" },
  read: { icon: BookOpen, color: "#B8687A" },
};
const DEFAULT_LOOK = { icon: Sparkles, color: "var(--sage)" };
// Tints are mixed from the habit colour and the card colour, so they work in light and dark mode.
const mix = (color, pct) => `color-mix(in srgb, ${color} ${pct}%, var(--card))`;

export const AmountHabit = ({ habit, value, readOnly, editing, onChange, onOpenLog, onEdit, onDelete }) => {
  const byName = /protein/i.test(habit.name) ? { icon: Beef, color: "#B8687A" } : /step/i.test(habit.name) || habit.unit === "steps" ? { icon: Footprints, color: "#78A083" } : null;
  const look = LOOK[habit.id] || byName || DEFAULT_LOOK;
  const Icon = look.icon;
  const plusRef = useRef(null);
  const pct = Math.min(1, value / habit.goal);
  const done = habitDone(habit, { [habit.id]: value });
  const over = habit.mode === "max" && value > habit.goal;

  const change = (next) => {
    const willBeDone = habitDone(habit, { [habit.id]: next });
    buzz(willBeDone && !done ? [15, 30, 25] : 8);
    if (willBeDone && !done && habit.mode !== "max") sparkle(plusRef.current);
    onChange(next);
  };

  return (
    <div data-testid={`habit-${habit.id}`} className="relative overflow-hidden rounded-3xl border p-3" style={{ background: mix(look.color, 8), borderColor: mix(look.color, 26) }}>
      <div className="absolute inset-y-0 left-0" style={{ width: `${pct * 100}%`, background: over ? mix("#E25C3B", 22) : mix(look.color, 20), transition: "width 500ms cubic-bezier(.2,.8,.2,1)" }} />
      <div className="relative flex items-center gap-3">
        <div className="relative w-12 h-12 rounded-2xl grid place-items-center shrink-0" style={{ background: look.color }}>
          <Icon className="w-6 h-6 text-white" />
          {done && (
            <span key="done" className="pop absolute -right-1.5 -top-1.5 w-5 h-5 rounded-full bg-[var(--sage)] border-2 border-[var(--card)] grid place-items-center">
              <Check className="w-3 h-3 text-white" strokeWidth={4} />
            </span>
          )}
        </div>
        <button data-testid={`habit-open-log-${habit.id}`} disabled={readOnly || editing} onClick={onOpenLog} className="press flex-1 min-w-0 text-left py-1">
          <p className="font-display font-bold text-base truncate">{habit.name}</p>
          <p className="text-sm text-[var(--muted)]" data-testid={`habit-value-${habit.id}`}>
            <b key={value} className="pop inline-block text-[var(--ink)] text-base">{fmt(value)}</b> / {habit.mode === "max" ? "max " : ""}{fmt(habit.goal)} {habit.unit}
            {done && <span className="ml-1 text-[var(--ok-text)] font-semibold">· done</span>}
            {over && <span className="ml-1 text-[var(--terra)] font-semibold">· over</span>}
          </p>
        </button>
        {editing ? (
          <div className="flex gap-2">
            <button data-testid={`edit-habit-${habit.id}`} onClick={onEdit} className="press w-11 h-11 rounded-2xl bg-[var(--card)] grid place-items-center" aria-label="Edit habit"><Pencil className="w-5 h-5" /></button>
            <button data-testid={`delete-habit-${habit.id}`} onClick={onDelete} className="press w-11 h-11 rounded-2xl bg-[var(--card)] text-red-500 grid place-items-center" aria-label="Delete habit"><Trash2 className="w-5 h-5" /></button>
          </div>
        ) : !readOnly && (
          <div className="flex gap-2">
            <button data-testid={`habit-decrement-${habit.id}`} disabled={value <= 0} onClick={() => change(Math.max(0, value - habit.step))} className="press w-11 h-11 rounded-2xl bg-[var(--card)] grid place-items-center disabled:opacity-40" aria-label="Less"><Minus className="w-5 h-5" /></button>
            <button ref={plusRef} data-testid={`habit-increment-${habit.id}`} onClick={() => change(value + habit.step)} className="press w-11 h-11 rounded-2xl text-white grid place-items-center shadow" style={{ background: look.color }} aria-label="More"><Plus className="w-5 h-5" /></button>
          </div>
        )}
      </div>
    </div>
  );
};
