import { HeartPulse, Gamepad2, Dumbbell, Flame } from "lucide-react";
import { buzz } from "@/lib/fx";

const tabs = [
  { id: "journey", label: "Journey", icon: Flame },
  { id: "care", label: "Habits", icon: HeartPulse },
  { id: "fit", label: "Fitness", icon: Dumbbell },
  { id: "game", label: "Games", icon: Gamepad2 },
];

export const BottomNav = ({ tab, setTab }) => (
  <nav className="fixed bottom-0 inset-x-0 z-40 safe-bottom pt-2 px-5 bg-[var(--card-85)] backdrop-blur-xl border-t border-[var(--line)] rounded-t-3xl shadow-[0_-8px_30px_var(--shadow)]">
    <div className="mx-auto max-w-md grid grid-cols-4 gap-1.5">
      {tabs.map(({ id, label, icon: Icon }) => {
        const active = tab === id;
        return (
          <button
            key={id}
            data-testid={`tab-${id}`}
            onClick={() => { if (!active) buzz(6); setTab(id); }}
            className={`press flex flex-col items-center justify-center gap-0.5 min-h-[58px] rounded-2xl text-[13px] font-semibold ${
              active ? "bg-[var(--terra)] text-white shadow-[0_6px_20px_var(--glow)]" : "text-[var(--muted)] hover:bg-[var(--soft)]"
            }`}
          >
            <Icon className={`w-5 h-5 ${active ? "pop" : ""}`} key={active ? "on" : "off"} />
            {label}
          </button>
        );
      })}
    </div>
  </nav>
);
