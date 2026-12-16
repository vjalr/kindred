import { Lightbulb } from "lucide-react";
import { StickFigure } from "./StickFigure";

export const HowTo = ({ ex, size = 120, testid }) => (
  <div className="flex gap-4 items-start" data-testid={testid}>
    <div className="shrink-0 rounded-2xl bg-[var(--soft)] p-1">
      <StickFigure poses={ex.poses} size={size} />
    </div>
    <div className="min-w-0 flex-1 space-y-2">
      <ol className="space-y-1.5 text-sm">
        {ex.steps.map((s, i) => (
          <li key={i} className="flex gap-2">
            <span className="shrink-0 w-5 h-5 rounded-full bg-[var(--inkbg)] text-white text-[11px] font-bold grid place-items-center mt-0.5">{i + 1}</span>
            <span>{s}</span>
          </li>
        ))}
      </ol>
      {ex.tip && <p className="flex gap-1.5 text-xs text-[var(--muted)]"><Lightbulb className="w-4 h-4 shrink-0 text-[var(--gold)]" /> {ex.tip}</p>}
    </div>
  </div>
);
