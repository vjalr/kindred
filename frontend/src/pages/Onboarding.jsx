import { useEffect, useState } from "react";
import { Flame, ArrowRight, ArrowLeft, UserPlus, Check, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { useCouple } from "@/lib/CoupleContext";
import { api, errMsg } from "@/lib/api";
import { MAX_MEMBERS } from "@/lib/people";
import { buzz } from "@/lib/fx";

const PALETTE = ["#F2753A", "#9D7BFF", "#3DD9A0", "#5AA9FF", "#FF8FB1", "#FFC24A"];
const HINTS = { me: "Profile one", partner: "Profile two" };

export default function Onboarding() {
  const { setSession } = useCouple();
  const [step, setStep] = useState("code");
  const [code, setCode] = useState("");
  const [space, setSpace] = useState(null);
  const [person, setPerson] = useState(null);
  const [newName, setNewName] = useState("");
  const [adding, setAdding] = useState(false);
  const [busy, setBusy] = useState(false);

  const [demoCode, setDemoCode] = useState(null);
  useEffect(() => {
    api.get("/demo").then(({ data }) => data?.demo && setDemoCode(data.code)).catch(() => {});
  }, []);

  const join = async (asCode) => {
    setBusy(true);
    try {
      const { data } = await api.post("/couples/join", { code: typeof asCode === "string" ? asCode : code });
      setSpace(data);
      setStep("who");
      if (data.created) toast.success(`New space ${data.code} created`);
    } catch (e) {
      toast.error(errMsg(e));
    } finally {
      setBusy(false);
    }
  };

  const addMe = async () => {
    setBusy(true);
    try {
      const { data } = await api.post(`/couples/${space.code}/members`, { name: newName.trim() });
      toast.success(`Welcome, ${data.name}!`);
      setSession({ code: space.code, person: data.id });
    } catch (e) {
      toast.error(errMsg(e));
      setBusy(false);
    }
  };

  const begin = () => {
    buzz(15);
    toast.success(`Linked to ${space.code}`);
    setSession({ code: space.code, person });
  };

  return (
    <div className="relative z-10 mx-auto max-w-md min-h-screen px-6 safe-top pb-10 flex flex-col" data-testid="onboarding-screen">
      <div className="pt-10 rise">
        <div className="w-14 h-14 rounded-2xl bg-[var(--terra)] grid place-items-center shadow-[0_0_40px_var(--glow)] mb-8 heart-beat">
          <Flame className="w-7 h-7 text-white" />
        </div>
        <h1 className="font-display text-5xl font-bold tracking-wide">Kindred</h1>
        <p className="mt-3 font-display text-2xl font-semibold leading-snug">66 days. A new you.<br />Side by side.</p>
        <p className="mt-4 text-[var(--muted)] text-base">Daily quests, XP and levels to reset your habits — plus workouts, a personal coach and game nights for couples, family and friends.</p>
      </div>

      {step === "code" && (
        <>
          <div className="mt-10 rise" style={{ animationDelay: "120ms" }}>
            <label htmlFor="code" className="text-sm font-semibold uppercase tracking-wider text-[var(--muted)]">Shared space code</label>
            <input
              id="code"
              data-testid="couple-code-input"
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              onKeyDown={(e) => { if (e.key === "Enter" && code.trim().length >= 3) join(); }}
              placeholder="e.g. SMITH42"
              maxLength={16}
              autoCapitalize="characters"
              className="mt-3 w-full h-16 rounded-2xl bg-[var(--card)] border-2 border-[var(--line)] px-5 font-display text-2xl font-bold tracking-[0.2em] outline-none focus:border-[var(--terra)] transition-colors"
            />
            <p className="mt-2 text-sm text-[var(--muted)]">Everyone uses the same code on their own phone. A new code creates a new space.</p>
          </div>
          <button
            data-testid="join-couple-button"
            disabled={code.trim().length < 3 || busy}
            onClick={join}
            className="press mt-auto mt-10 h-16 rounded-2xl bg-[var(--terra)] text-white font-display text-lg font-bold flex items-center justify-center gap-2 shadow-lg disabled:opacity-40"
          >
            {busy ? "Opening..." : "Continue"} <ArrowRight className="w-5 h-5" />
          </button>
          {demoCode && (
            <button
              data-testid="try-demo-button"
              disabled={busy}
              onClick={() => { setCode(demoCode); join(demoCode); }}
              className="press mt-3 h-14 rounded-2xl bg-[var(--card)] border-2 border-[var(--line)] font-display text-base font-bold flex items-center justify-center gap-2 disabled:opacity-40"
            >
              <Sparkles className="w-5 h-5 text-[var(--terra)]" /> Try the demo (Alex, Sam & Jordan)
            </button>
          )}
        </>
      )}

      {step === "who" && space && (
        <>
          <div className="mt-10 rise">
            <p className="text-sm font-semibold uppercase tracking-wider text-[var(--muted)] mb-3">Who's holding this phone?</p>
            <div className="grid grid-cols-2 gap-3" data-testid="member-choices">
              {space.members.map((m, i) => {
                const sel = person === m.id;
                return (
                  <button key={m.id} data-testid={`select-${m.id}-profile`} onClick={() => { setPerson(m.id); setAdding(false); buzz(8); }}
                    className={`press rounded-3xl p-5 text-left border-2 ${sel ? "bg-[var(--card)] shadow-lg" : "bg-[var(--card-60)] border-transparent"}`}
                    style={{ borderColor: sel ? PALETTE[i % 6] : undefined }}>
                    <span className="w-10 h-10 rounded-full mb-3 grid place-items-center" style={{ background: PALETTE[i % 6] }}>
                      {sel && <Check className="w-5 h-5 text-white" strokeWidth={3} />}
                    </span>
                    <span className="block font-display text-xl font-bold truncate">{m.name}</span>
                    <span className="block text-sm text-[var(--muted)]">{HINTS[m.id] || "Member"}</span>
                  </button>
                );
              })}
              {space.members.length < MAX_MEMBERS && !adding && (
                <button data-testid="add-me-button" onClick={() => { setAdding(true); setPerson(null); }}
                  className="press rounded-3xl p-5 text-left border-2 border-dashed border-[var(--line)] text-[var(--muted)]">
                  <span className="w-10 h-10 rounded-full mb-3 grid place-items-center bg-[var(--soft)]"><UserPlus className="w-5 h-5" /></span>
                  <span className="block font-display text-xl font-bold">I'm new</span>
                  <span className="block text-sm">Add me to this space</span>
                </button>
              )}
            </div>
            {adding && (
              <div className="mt-4 rise space-y-3">
                <input data-testid="new-member-name-input" autoFocus value={newName} maxLength={24} onChange={(e) => setNewName(e.target.value)} placeholder="Your name"
                  className="w-full h-14 rounded-2xl bg-[var(--card)] border-2 border-[var(--line)] px-4 text-lg font-semibold outline-none focus:border-[var(--terra)]" />
                <p className="text-sm text-[var(--muted)]">You'll get your own habits, workouts and scores. Up to {MAX_MEMBERS} people per space.</p>
              </div>
            )}
            <p className="mt-4 text-sm text-[var(--muted)]">Tip: the first two profiles can be renamed later in Settings.</p>
          </div>

          <div className="mt-auto pt-10 grid grid-cols-[auto,1fr] gap-3">
            <button data-testid="onboarding-back" onClick={() => { setStep("code"); setPerson(null); setAdding(false); }} className="press w-16 h-16 rounded-2xl bg-[var(--card)] border-2 border-[var(--line)] grid place-items-center" aria-label="Back"><ArrowLeft className="w-5 h-5" /></button>
            {adding ? (
              <button data-testid="join-couple-button" disabled={!newName.trim() || busy} onClick={addMe}
                className="press h-16 rounded-2xl bg-[var(--terra)] text-white font-display text-lg font-bold flex items-center justify-center gap-2 shadow-lg disabled:opacity-40">
                {busy ? "Adding..." : "Join the space"} <ArrowRight className="w-5 h-5" />
              </button>
            ) : (
              <button data-testid="join-couple-button" disabled={!person} onClick={begin}
                className="press h-16 rounded-2xl bg-[var(--terra)] text-white font-display text-lg font-bold flex items-center justify-center gap-2 shadow-lg disabled:opacity-40">
                Let's begin <ArrowRight className="w-5 h-5" />
              </button>
            )}
          </div>
        </>
      )}
    </div>
  );
}
