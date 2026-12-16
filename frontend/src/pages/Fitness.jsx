import { useState } from "react";
import { useCouple } from "@/lib/CoupleContext";
import { PageHeader } from "./SelfCare";
import { WeekStats } from "@/components/fit/WeekStats";
import { GoalPicker } from "@/components/fit/GoalPicker";
import { RoutineList } from "@/components/fit/RoutineList";
import { RoutineDetail } from "@/components/fit/RoutineDetail";
import { RoutinePlayer } from "@/components/fit/RoutinePlayer";
import { ExerciseLibrary } from "@/components/fit/ExerciseLibrary";
import { BrowseRoutines } from "@/components/fit/BrowseRoutines";
import { WeightCard } from "@/components/fit/WeightCard";
import { RecentWorkouts } from "@/components/fit/RecentWorkouts";
import { Programs } from "@/components/fit/Programs";
import { ActivityStarter, ActivityTracker, loadActivity, startActivity } from "@/components/fit/ActivityTracker";
import { CoachCard, CoachPage } from "@/components/fit/Coach";

export default function Fitness({ onSettings }) {
  const { state } = useCouple();
  // A walk/run in progress survives closing the app: reopen straight into it.
  const [view, setView] = useState(() => (loadActivity() ? { name: "activity" } : { name: "home" }));
  const [from, setFrom] = useState("home");
  const [filters, setFilters] = useState({ goal: "fit", level: "all", len: "all", focus: "all", shown: 12 });
  const go = (name, routine) => { setView({ name, routine }); window.scrollTo({ top: 0 }); };
  const open = (origin) => (r) => { setFrom(origin); go("detail", r); };

  if (view.name === "activity") return <ActivityTracker onDone={() => go("home")} />;
  if (view.name === "coach") return <CoachPage onBack={() => go("home")} onRoutine={open("coach")} onActivity={(kind) => { startActivity(kind, true); go("activity"); }} />;
  if (view.name === "detail") return <RoutineDetail routine={view.routine} onBack={() => go(from)} onStart={() => go("play", view.routine)} />;
  if (view.name === "play") return <RoutinePlayer routine={view.routine} onExit={() => go("home")} />;
  if (view.name === "library") return <ExerciseLibrary onBack={() => go("home")} />;
  if (view.name === "browse") return <BrowseRoutines filters={filters} setFilters={setFilters} onOpen={open("browse")} onBack={() => go("home")} />;

  return (
    <div className="space-y-7" data-testid="fitness-page">
      <PageHeader kicker="Move together" title="Fitness" onSettings={onSettings} />
      <CoachCard onOpen={() => go("coach")} onSetup={() => go("coach")} />
      <WeekStats />
      <Programs onOpenDay={open("home")} />
      <ActivityStarter onStart={(kind, gps) => { startActivity(kind, gps); go("activity"); }} />
      <GoalPicker />
      <RoutineList onOpen={open("home")} onLibrary={() => go("library")} onBrowse={(g) => { setFilters({ goal: g, level: "all", len: "all", focus: "all", shown: 12 }); go("browse"); }} />
      <WeightCard key={state.code} />
      <RecentWorkouts />
    </div>
  );
}
