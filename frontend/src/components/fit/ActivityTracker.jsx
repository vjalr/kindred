import { useEffect, useRef, useState } from "react";
import { Footprints, Bike, Pause, Play, Square, MapPin, X, Check, Zap } from "lucide-react";
import { toast } from "sonner";
import { useCouple } from "@/lib/CoupleContext";
import { api, errMsg, fmt, todayStr } from "@/lib/api";
import { colorOf, memberIds } from "@/lib/people";
import { buzz, celebrate } from "@/lib/fx";

const KEY = "kindred_activity";
export const KINDS = {
  walk: { label: "Walk", icon: Footprints, color: "#78A083", verb: "walk" },
  run: { label: "Run", icon: Zap, color: "#F2753A", verb: "run" },
  cycle: { label: "Cycle", icon: Bike, color: "#5B9BD5", verb: "ride" },
};

export const ActivityIcon = ({ kind, className }) => {
  const Icon = (KINDS[kind] || KINDS.walk).icon;
  return <Icon className={className} />;
};

export const loadActivity = () => {
  try { return JSON.parse(localStorage.getItem(KEY)); } catch { return null; }
};
const saveActivity = (a) => { try { a ? localStorage.setItem(KEY, JSON.stringify(a)) : localStorage.removeItem(KEY); } catch { /* storage blocked */ } };

const elapsedMs = (a) => (a.pausedAt ? a.pausedAt : Date.now()) - a.startedAt - a.pausedMs;
const clock = (ms) => {
  const s = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60;
  const p = (n) => String(n).padStart(2, "0");
  return h ? `${h}:${p(m)}:${p(sec)}` : `${p(m)}:${p(sec)}`;
};
const haversineKm = (a, b) => {
  const R = 6371, rad = (x) => (x * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat), dLon = rad(b.lon - a.lon);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
};
const partOfDay = () => { const h = new Date().getHours(); return h < 12 ? "Morning" : h < 17 ? "Afternoon" : h < 21 ? "Evening" : "Night"; };

// Home-screen card: pick an activity to start.
export const ActivityStarter = ({ onStart }) => {
  const [gps, setGps] = useState(true);
  return (
    <section className="rounded-3xl bg-[var(--card)] border border-[var(--line)] p-5 space-y-4 shadow-sm rise" data-testid="activity-starter">
      <div>
        <p className="font-display text-lg font-bold">Walk, run or ride</p>
        <p className="text-sm text-[var(--muted)]">Track time (and distance with GPS) — it counts toward your exercise habit.</p>
      </div>
      <div className="grid grid-cols-3 gap-2">
        {Object.entries(KINDS).map(([k, v]) => (
          <button key={k} data-testid={`start-activity-${k}`} onClick={() => onStart(k, gps)}
            className="press rounded-2xl py-4 text-white font-display font-bold flex flex-col items-center gap-1.5 shadow-md" style={{ background: v.color }}>
            <v.icon className="w-7 h-7" /> {v.label}
          </button>
        ))}
      </div>
      <label className="flex items-center gap-3 text-sm font-semibold cursor-pointer select-none">
        <input type="checkbox" data-testid="activity-gps-toggle" checked={gps} onChange={(e) => setGps(e.target.checked)} className="w-5 h-5 accent-[var(--terra)]" />
        <MapPin className="w-4 h-4 text-[var(--terra)]" /> Measure distance with GPS
      </label>
      <p className="text-xs text-[var(--muted)] -mt-2">Keep Kindred open while you move — phones pause GPS for apps in the background. You can always type the distance at the end.</p>
    </section>
  );
};

export const startActivity = (kind, gps) => {
  const a = { kind, startedAt: Date.now(), pausedMs: 0, pausedAt: null, gps, km: 0, last: null };
  saveActivity(a);
  return a;
};

// Full-screen live tracker + save form.
export const ActivityTracker = ({ onDone }) => {
  const { state, me, base, mutate } = useCouple();
  const [a, setA] = useState(loadActivity);
  const [, tick] = useState(0);
  const [finished, setFinished] = useState(false);
  const [gpsState, setGpsState] = useState(a?.gps ? "starting" : "off");
  const ref = useRef(a);
  ref.current = a;
  const kind = KINDS[a?.kind] || KINDS.walk;

  const update = (patch) => setA((cur) => { const next = { ...cur, ...patch }; saveActivity(next); return next; });

  // Clock tick
  useEffect(() => { const t = setInterval(() => tick((n) => n + 1), 1000); return () => clearInterval(t); }, []);

  // Keep the screen on while tracking (where supported)
  useEffect(() => {
    let lock;
    const request = async () => { try { lock = await navigator.wakeLock?.request("screen"); } catch { /* not allowed */ } };
    if (!finished) request();
    const onVis = () => { if (!document.hidden && !finished) request(); };
    document.addEventListener("visibilitychange", onVis);
    return () => { document.removeEventListener("visibilitychange", onVis); lock?.release?.().catch(() => {}); };
  }, [finished]);

  // GPS distance
  useEffect(() => {
    if (!a?.gps || finished || !navigator.geolocation) { if (a?.gps && !navigator.geolocation) setGpsState("unavailable"); return; }
    const id = navigator.geolocation.watchPosition((pos) => {
      const cur = ref.current;
      if (!cur || cur.pausedAt) return;
      const { latitude: lat, longitude: lon, accuracy } = pos.coords;
      setGpsState(accuracy <= 35 ? "good" : "weak");
      if (accuracy > 35) return;
      const pt = { lat, lon };
      if (!cur.last) { update({ last: pt }); return; }
      const d = haversineKm(cur.last, pt);
      if (d < 0.004) return; // ignore GPS jitter under 4 m
      if (d > 0.5) { update({ last: pt }); return; } // a jump, not movement
      update({ last: pt, km: cur.km + d });
    }, (err) => setGpsState(err.code === 1 ? "denied" : "unavailable"), { enableHighAccuracy: true, maximumAge: 2000, timeout: 20000 });
    return () => navigator.geolocation.clearWatch(id);
  }, [a?.gps, finished]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!a) return null;
  const ms = elapsedMs(a);
  const paused = !!a.pausedAt;
  const pace = a.km > 0.05 ? ms / 60000 / a.km : null;

  const pause = () => { buzz(15); update({ pausedAt: Date.now() }); };
  const resume = () => { buzz(15); update({ pausedMs: a.pausedMs + (Date.now() - a.pausedAt), pausedAt: null, last: null }); };
  const finish = () => { buzz([20, 40, 20]); if (!paused) update({ pausedAt: Date.now() }); setFinished(true); };
  const discard = () => { saveActivity(null); onDone(); };

  if (finished) return <SaveActivity a={a} ms={ms} onSaved={() => { saveActivity(null); onDone(true); }} onBack={() => setFinished(false)} onDiscard={discard} state={state} me={me} base={base} mutate={mutate} />;

  const gpsText = { starting: "Finding GPS…", good: "GPS on", weak: "Weak GPS signal", denied: "Location not allowed", unavailable: "GPS unavailable", off: "No GPS — enter distance at the end" }[gpsState];
  return (
    <div className="pt-4 space-y-6" data-testid="activity-tracker">
      <div className="flex items-center justify-between">
        <p className="flex items-center gap-2 font-display text-xl font-bold"><span className="w-10 h-10 rounded-2xl grid place-items-center text-white" style={{ background: kind.color }}><kind.icon className="w-5 h-5" /></span>{partOfDay()} {kind.verb}</p>
        <span className={`text-xs font-semibold rounded-full px-3 py-1.5 flex items-center gap-1 ${gpsState === "good" ? "bg-[var(--ok-bg)] text-[var(--ok-text)]" : "bg-[var(--soft)] text-[var(--muted)]"}`} data-testid="activity-gps-status">
          <MapPin className="w-3.5 h-3.5" /> {gpsText}
        </span>
      </div>

      <div className="rounded-[32px] p-8 text-center text-white shadow-xl relative overflow-hidden" style={{ background: `linear-gradient(160deg, ${kind.color}, color-mix(in srgb, ${kind.color} 60%, #2C221E))` }}>
        <p className="text-sm font-semibold text-white/75">{paused ? "Paused" : "Time"}</p>
        <p className={`font-display text-7xl font-extrabold tabular-nums tracking-tight ${paused ? "opacity-60" : ""}`} data-testid="activity-clock">{clock(ms)}</p>
        <div className="mt-6 grid grid-cols-2 gap-3">
          <div className="rounded-2xl bg-white/15 py-3">
            <p className="font-display text-3xl font-extrabold tabular-nums" data-testid="activity-km">{a.gps ? a.km.toFixed(2) : "–"}</p>
            <p className="text-xs font-semibold text-white/80">km</p>
          </div>
          <div className="rounded-2xl bg-white/15 py-3">
            <p className="font-display text-3xl font-extrabold tabular-nums">{pace ? `${Math.floor(pace)}:${String(Math.round((pace % 1) * 60)).padStart(2, "0")}` : "–"}</p>
            <p className="text-xs font-semibold text-white/80">min / km</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        {paused ? (
          <button data-testid="activity-resume" onClick={resume} className="press h-16 rounded-2xl bg-[var(--sage)] text-white font-display text-lg font-bold flex items-center justify-center gap-2 shadow-md"><Play className="w-5 h-5 fill-white" /> Resume</button>
        ) : (
          <button data-testid="activity-pause" onClick={pause} className="press h-16 rounded-2xl bg-[var(--card)] border-2 border-[var(--line)] font-display text-lg font-bold flex items-center justify-center gap-2"><Pause className="w-5 h-5" /> Pause</button>
        )}
        <button data-testid="activity-finish" onClick={finish} className="press h-16 rounded-2xl bg-[var(--inkbg)] text-white font-display text-lg font-bold flex items-center justify-center gap-2 shadow-md"><Square className="w-5 h-5 fill-white" /> Finish</button>
      </div>
      <button data-testid="activity-discard" onClick={discard} className="press w-full h-12 rounded-2xl font-semibold text-[var(--muted)] flex items-center justify-center gap-2"><X className="w-4 h-4" /> Discard</button>
    </div>
  );
};

const SaveActivity = ({ a, ms, onSaved, onBack, onDiscard, state, me, base, mutate }) => {
  const kind = KINDS[a.kind] || KINDS.walk;
  const [mins, setMins] = useState(Math.max(1, Math.round(ms / 60000)));
  const [km, setKm] = useState(a.km ? a.km.toFixed(2) : "");
  const [steps, setSteps] = useState("");
  const everyone = memberIds(state);
  const [who, setWho] = useState([me]);
  const [busy, setBusy] = useState(false);
  const toggle = (p) => setWho((w) => (w.includes(p) ? (w.length > 1 ? w.filter((x) => x !== p) : w) : [...w, p]));

  const save = async () => {
    setBusy(true);
    try {
      const kmNum = parseFloat(km);
      await mutate(() => api.post(`${base}/workouts`, {
        persons: who, date: todayStr(), routine_id: `activity-${a.kind}`, title: `${partOfDay()} ${kind.verb}`,
        minutes: Math.max(1, Math.min(600, Number(mins) || 1)), kind: a.kind,
        km: kmNum > 0 ? Math.round(kmNum * 100) / 100 : null, steps: Number(steps) > 0 ? Number(steps) : null,
      }));
      celebrate();
      toast.success(`${kind.label} saved${kmNum > 0 ? ` · ${fmt(Math.round(kmNum * 100) / 100)} km` : ""}`);
      onSaved();
    } catch (e) { toast.error(errMsg(e)); setBusy(false); }
  };

  const inputCls = "mt-1 w-full h-14 rounded-2xl bg-[var(--card)] border-2 border-[var(--line)] px-4 text-lg font-semibold outline-none focus:border-[var(--terra)]";
  return (
    <div className="pt-6 space-y-5 rise" data-testid="activity-save">
      <h1 className="text-3xl font-extrabold tracking-tight">Nice {kind.verb}! 🎉</h1>
      <div className="grid grid-cols-2 gap-3">
        <label className="text-sm font-semibold text-[var(--muted)]">Minutes<input data-testid="activity-minutes" type="number" inputMode="numeric" value={mins} onChange={(e) => setMins(e.target.value)} className={inputCls} /></label>
        <label className="text-sm font-semibold text-[var(--muted)]">Distance (km)<input data-testid="activity-km-input" type="number" inputMode="decimal" step="0.01" value={km} onChange={(e) => setKm(e.target.value)} placeholder="optional" className={inputCls} /></label>
      </div>
      {a.kind !== "cycle" && (
        <label className="block text-sm font-semibold text-[var(--muted)]">Steps (from your phone's health app, optional)<input data-testid="activity-steps" type="number" inputMode="numeric" value={steps} onChange={(e) => setSteps(e.target.value)} className={inputCls} /></label>
      )}
      {everyone.length > 1 && (
        <div>
          <p className="text-sm font-semibold text-[var(--muted)] mb-2">Who came along?</p>
          <div className="flex flex-wrap gap-2">
            {everyone.map((p) => {
              const on = who.includes(p);
              return (
                <button key={p} data-testid={`activity-who-${p}`} onClick={() => toggle(p)}
                  className={`press h-11 rounded-full px-4 font-semibold border-2 flex items-center gap-2 ${on ? "bg-[var(--inkbg)] text-white border-[var(--inkbg)]" : "bg-[var(--card)] border-[var(--line)]"}`}>
                  <span className="w-4 h-4 rounded-full grid place-items-center" style={{ background: colorOf(state, p) }}>{on && <Check className="w-3 h-3 text-white" strokeWidth={4} />}</span>
                  {state.names[p]}
                </button>
              );
            })}
          </div>
        </div>
      )}
      <button data-testid="activity-save-button" disabled={busy} onClick={save} className="press w-full h-16 rounded-2xl bg-[var(--terra)] text-white font-display text-lg font-bold shadow-lg disabled:opacity-40">
        {busy ? "Saving..." : "Save"}
      </button>
      <div className="grid grid-cols-2 gap-3">
        <button data-testid="activity-back" onClick={onBack} className="press h-12 rounded-2xl bg-[var(--card)] border-2 border-[var(--line)] font-semibold">Keep going</button>
        <button data-testid="activity-discard-final" onClick={onDiscard} className="press h-12 rounded-2xl font-semibold text-[var(--muted)]">Discard</button>
      </div>
    </div>
  );
};
