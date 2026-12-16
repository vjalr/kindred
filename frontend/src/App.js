import { useEffect, useRef, useState } from "react";
import "@/App.css";
import { Toaster } from "@/components/ui/sonner";
import { CoupleProvider, useCouple } from "@/lib/CoupleContext";
import Onboarding from "@/pages/Onboarding";
import SelfCare from "@/pages/SelfCare";
import Games from "@/pages/Games";
import Fitness from "@/pages/Fitness";
import Journey from "@/pages/Journey";
import { BottomNav } from "@/components/BottomNav";
import { SettingsSheet } from "@/components/SettingsSheet";
import { MessageBanner } from "@/components/MessageBanner";
import { applyTheme, watchSystemTheme } from "@/lib/theme";

const ORDER = ["journey", "care", "fit", "game"];

const Loading = () => (
  <div className="min-h-screen grid place-items-center" data-testid="app-loading">
    <div className="flex flex-col items-center gap-4 fade-in">
      <div className="w-16 h-16 rounded-3xl bg-[var(--terra)] grid place-items-center shadow-[0_0_40px_var(--glow)] heart-beat">
        <svg viewBox="0 0 24 24" className="w-8 h-8" fill="white"><path d="M12 21s-7.5-4.6-9.6-9.2C.9 8.4 3 4.5 6.7 4.5c2.1 0 3.6 1.2 4.3 2.5.7-1.3 2.2-2.5 4.3-2.5 3.7 0 5.8 3.9 4.3 7.3C19.5 16.4 12 21 12 21z" /></svg>
      </div>
      <p className="text-sm font-semibold text-[var(--muted)]">Waking up Kindred…</p>
    </div>
  </div>
);

const Shell = () => {
  const { session, state } = useCouple();
  const [tab, setTabState] = useState("journey");
  const dir = useRef(1);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const setTab = (t) => { dir.current = ORDER.indexOf(t) >= ORDER.indexOf(tab) ? 1 : -1; setTabState(t); window.scrollTo({ top: 0 }); };

  useEffect(() => { document.getElementById("splash")?.remove(); }, []);

  if (!session) return <Onboarding />;
  if (!state) return <Loading />;
  return (
    <div className="relative z-10 mx-auto max-w-md min-h-screen">
      <MessageBanner />
      <main key={tab} className="px-5 safe-top pb-32 tab-in" style={{ "--tab-dir": `${dir.current * 18}px` }}>
        {tab === "journey" && <Journey onSettings={() => setSettingsOpen(true)} />}
        {tab === "care" && <SelfCare onSettings={() => setSettingsOpen(true)} />}
        {tab === "fit" && <Fitness onSettings={() => setSettingsOpen(true)} />}
        {tab === "game" && <Games onSettings={() => setSettingsOpen(true)} />}
      </main>
      <BottomNav tab={tab} setTab={setTab} />
      <SettingsSheet open={settingsOpen} onOpenChange={setSettingsOpen} />
    </div>
  );
};

function App() {
  const [dark, setDark] = useState(() => document.documentElement.classList.contains("dark"));
  useEffect(() => {
    applyTheme();
    setDark(document.documentElement.classList.contains("dark"));
    const stop = watchSystemTheme();
    const obs = new MutationObserver(() => setDark(document.documentElement.classList.contains("dark")));
    obs.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
    return () => { stop(); obs.disconnect(); };
  }, []);
  return (
    <div className="App grain min-h-screen">
      <CoupleProvider>
        <Shell />
      </CoupleProvider>
      <Toaster position="bottom-center" offset={100} mobileOffset={{ bottom: 104 }} richColors theme={dark ? "dark" : "light"} />
    </div>
  );
}

export default App;
