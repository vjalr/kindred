import { useRef } from "react";
import { Check, Trash2, Pencil } from "lucide-react";
import { buzz, sparkle } from "@/lib/fx";

export const HabitRow = ({ habit, done, readOnly, editing, onToggle, onEdit, onDelete }) => {
  const boxRef = useRef(null);
  const toggle = () => {
    if (!done) { buzz([12, 30, 18]); sparkle(boxRef.current); } else buzz(8);
    onToggle();
  };
  return (
    <div data-testid={`habit-${habit.id}`} className={`flex items-center gap-3 rounded-3xl p-2 pr-3 border transition-colors duration-300 ${done ? "bg-[var(--ok-bg)] border-[var(--ok-line)]" : "bg-[var(--card)] border-[var(--line)]"}`}>
      <button
        data-testid={`habit-checkbox-${habit.id}`}
        disabled={readOnly || editing}
        onClick={toggle}
        className="press flex-1 flex items-center gap-3 min-h-[56px] text-left px-2 rounded-2xl"
      >
        <span ref={boxRef} className={`w-10 h-10 shrink-0 rounded-xl grid place-items-center border-2 ${done ? "bg-[var(--sage)] border-[var(--sage)]" : "border-[var(--line)]"}`}
          style={{ transition: "background-color 200ms ease, border-color 200ms ease" }}>
          {done && <Check key="tick" className="pop w-6 h-6 text-white" strokeWidth={3} />}
        </span>
        <span className={`font-semibold text-base ${done ? "text-[var(--ok-text)] line-through decoration-2 decoration-[var(--sage)]" : ""}`}>{habit.name}</span>
      </button>
      {editing && (
        <div className="flex gap-2">
          <button data-testid={`edit-habit-${habit.id}`} onClick={onEdit} className="press w-11 h-11 rounded-2xl bg-[var(--soft)] grid place-items-center" aria-label="Edit habit"><Pencil className="w-5 h-5" /></button>
          <button data-testid={`delete-habit-${habit.id}`} onClick={onDelete} className="press w-11 h-11 rounded-2xl bg-red-500/10 text-red-500 grid place-items-center" aria-label="Delete habit"><Trash2 className="w-5 h-5" /></button>
        </div>
      )}
    </div>
  );
};
