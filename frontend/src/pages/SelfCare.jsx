import { useEffect, useRef, useState } from "react";
import { Settings, Pencil, Check, CalendarDays, Sparkles } from "lucide-react";
import { HistorySheet } from "@/components/care/HistorySheet";
import { RecapSheet } from "@/components/care/RecapSheet";
import { useCouple } from "@/lib/CoupleContext";
import { progress } from "@/lib/api";
import { celebrate } from "@/lib/fx";
import { TodayCompare } from "@/components/care/TodayCompare";
import { CareActions } from "@/components/care/CareActions";
import { HabitList } from "@/components/care/HabitList";
import { PersonPicker } from "@/components/PersonPicker";

const greeting = () => {
  const h = new Date().getHours();
  return h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
};

export const PageHeader = ({ kicker, title, onSettings, children }) => (
  <header className="flex items-start justify-between gap-3 pt-4 pb-6 rise">
    <div className="min-w-0">
      <p className="text-sm font-semibold text-[var(--muted)]">{kicker}</p>
      <h1 className="text-4xl font-extrabold tracking-tight truncate" data-testid="page-title">{title}</h1>
    </div>
    <div className="flex gap-2 shrink-0">
      {children}
      <button data-testid="settings-button" onClick={onSettings} className="press w-12 h-12 shrink-0 rounded-2xl bg-[var(--card)] border border-[var(--line)] grid place-items-center shadow-sm" aria-label="Settings">
        <Settings className="w-5 h-5" />
      </button>
    </div>
  </header>
);

// Fire the big celebration once when I finish all my habits for the day.
const useAllDoneCelebration = () => {
  const { state, me } = useCouple();
  const { done, total } = progress(state, me);
  const prev = useRef(null);
  useEffect(() => {
    const all = total > 0 && done === total;
    if (prev.current !== null && all && !prev.current) celebrate();
    prev.current = all;
  }, [done, total]);
};

export default function SelfCare({ onSettings }) {
  const { state, me } = useCouple();
  const [view, setView] = useState(me);
  const [editing, setEditing] = useState(false);
  const [history, setHistory] = useState(false);
  const [recap, setRecap] = useState(false);
  useAllDoneCelebration();
  const viewId = state.names[view] !== undefined ? view : me;
  const mine = viewId === me;

  return (
    <div className="space-y-6" data-testid="self-care-page">
      <PageHeader kicker={greeting()} title={state.names[me]} onSettings={onSettings}>
        <button data-testid="open-recap-button" onClick={() => setRecap(true)} className="press w-12 h-12 shrink-0 rounded-2xl bg-[var(--card)] border border-[var(--line)] grid place-items-center shadow-sm" aria-label="Weekly recap">
          <Sparkles className="w-5 h-5 text-[var(--terra)]" />
        </button>
      </PageHeader>
      <TodayCompare />
      <CareActions />

      <section className="rise" style={{ animationDelay: "180ms" }}>
        <div className="flex items-center gap-2 mb-4">
          <PersonPicker className="flex-1 min-w-0" value={viewId} onChange={(p) => { setView(p); setEditing(false); }} testid="view-habits"
            label={(p, name) => (p === me ? "My habits" : `${name}'s`)} />
          {viewId === me && (
            <button data-testid="edit-habits-button" onClick={() => setEditing(!editing)}
              className={`press w-12 h-12 shrink-0 rounded-2xl grid place-items-center border ${editing ? "bg-[var(--inkbg)] text-white border-transparent" : "bg-[var(--card)] border-[var(--line)]"}`} aria-label="Edit habits">
              {editing ? <Check className="w-5 h-5" /> : <Pencil className="w-5 h-5" />}
            </button>
          )}
        </div>
        <HabitList key={viewId} person={viewId} values={state.today[viewId]} readOnly={!mine} editing={mine && editing} />
        <div className="mt-4 grid grid-cols-2 gap-3">
          <button data-testid="open-history-button" onClick={() => setHistory(true)} className="press h-14 rounded-2xl bg-[var(--card)] border-2 border-[var(--line)] font-display font-bold flex items-center justify-center gap-2">
            <CalendarDays className="w-5 h-5 text-[var(--terra)]" /> History
          </button>
          <button data-testid="open-recap-button-bottom" onClick={() => setRecap(true)} className="press h-14 rounded-2xl bg-[var(--card)] border-2 border-[var(--line)] font-display font-bold flex items-center justify-center gap-2">
            <Sparkles className="w-5 h-5 text-[var(--terra)]" /> Our week
          </button>
        </div>
      </section>
      <HistorySheet open={history} onOpenChange={setHistory} />
      <RecapSheet open={recap} onOpenChange={setRecap} />
    </div>
  );
}
