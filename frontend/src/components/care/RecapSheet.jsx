import { useEffect, useRef, useState } from "react";
import { Heart, Share2, Flame, Dumbbell, Route, Star, ChevronLeft, ChevronRight } from "lucide-react";
import { toast } from "sonner";
import { toPng } from "html-to-image";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { useCouple } from "@/lib/CoupleContext";
import { api, fmt, shiftDate, todayStr } from "@/lib/api";
import { colorOf, joinNames } from "@/lib/people";
import { buzz } from "@/lib/fx";

const pretty = (iso) => new Date(`${iso}T00:00:00`).toLocaleDateString(undefined, { day: "numeric", month: "short" });
const DOW = (iso) => new Date(`${iso}T00:00:00`).toLocaleDateString(undefined, { weekday: "narrow" });

const headline = (data) => {
  const t = data.together;
  const avg = data.people.reduce((s, p) => s + p.completion, 0) / Math.max(1, data.people.length);
  if (t.all_qualified_days >= 5) return "Unstoppable together";
  const perfect = data.people.filter((p) => p.streak_days === 7);
  if (perfect.length === 1 && data.people.length > 1) return `${perfect[0].name} didn't miss a day!`;
  if (perfect.length > 1) return "A perfect week";
  if (avg >= 70) return "What a week!";
  if (t.count >= 4) return "Moving as a team";
  if (avg >= 40) return "Steady and strong";
  if (t.proud + t.nudges >= 5) return "Full of love";
  return "Every day is a fresh start";
};

const PersonBlock = ({ p, color, star }) => (
  <div className="rounded-2xl bg-white/80 p-3.5 text-[#2C221E]" data-testid={`recap-person-${p.id}`}>
    <div className="flex items-center justify-between gap-2">
      <p className="font-display font-bold text-lg truncate flex items-center gap-1.5">
        <span className="w-3 h-3 rounded-full shrink-0" style={{ background: color }} />{p.name}
        {star && <Star className="w-4 h-4 fill-[#E5A93C] text-[#E5A93C]" />}
      </p>
      <p className="font-display text-2xl font-extrabold" style={{ color }}>{p.completion}%</p>
    </div>
    <div className="mt-2 flex gap-1.5" aria-label="Streak days this week">
      {p.days.map((d) => (
        <span key={d.date} className="flex-1 flex flex-col items-center gap-1">
          <span className="w-full h-2.5 rounded-full" style={{ background: d.qualifies ? color : d.done ? `${color}55` : "#EADFD4" }} />
          <span className="text-[10px] font-bold text-[#7C6F68]">{DOW(d.date)}</span>
        </span>
      ))}
    </div>
    <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-xs font-semibold text-[#5A4D46]">
      <span className="flex items-center gap-1"><Flame className="w-3.5 h-3.5 text-[#E5A93C]" /> {p.streak_days}/7 streak days</span>
      {p.workouts.count > 0 && <span className="flex items-center gap-1"><Dumbbell className="w-3.5 h-3.5" /> {p.workouts.count} · {p.workouts.minutes} min</span>}
      {p.workouts.km > 0 && <span className="flex items-center gap-1"><Route className="w-3.5 h-3.5" /> {fmt(p.workouts.km)} km</span>}
      {p.habit_totals.slice(0, 3).map((h) => <span key={h.id}>{h.name}: {fmt(h.total)} {h.unit}</span>)}
      {p.weight_change !== null && p.weight_change !== 0 && <span>{p.weight_change > 0 ? "+" : ""}{fmt(p.weight_change)} kg</span>}
    </div>
  </div>
);

export const RecapSheet = ({ open, onOpenChange }) => {
  const { state, base } = useCouple();
  const [end, setEnd] = useState(todayStr());
  const [data, setData] = useState(null);
  const [busy, setBusy] = useState(false);
  const cardRef = useRef(null);

  useEffect(() => {
    if (!open) return;
    setData(null);
    api.get(`${base}/recap`, { params: { end } }).then(({ data }) => setData(data)).catch(() => toast.error("Couldn't load the recap"));
  }, [open, end, base]);

  const share = async () => {
    if (!cardRef.current) return;
    setBusy(true);
    buzz(12);
    try {
      const url = await toPng(cardRef.current, { pixelRatio: 3, cacheBust: true });
      const blob = await (await fetch(url)).blob();
      const file = new File([blob], `kindred-week-${end}.png`, { type: "image/png" });
      if (navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], title: "Our week on Kindred" });
      } else {
        const a = document.createElement("a");
        a.href = url; a.download = file.name; a.click();
        toast.success("Image saved");
      }
    } catch (e) {
      if (e?.name !== "AbortError") toast.error("Couldn't create the image");
    } finally { setBusy(false); }
  };

  const names = data ? joinNames(data.people.map((p) => p.name)) : "";
  const t = data?.together;
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="bottom" className="rounded-t-3xl bg-[var(--sand)] h-[94vh] overflow-y-auto" data-testid="recap-sheet">
        <SheetHeader><SheetTitle className="font-display text-2xl text-left">Your week</SheetTitle></SheetHeader>
        <div className="max-w-md mx-auto mt-3 space-y-4 pb-8">
          <div className="flex items-center justify-between">
            <button data-testid="recap-prev" onClick={() => setEnd(shiftDate(end, -7))} className="press w-11 h-11 rounded-xl bg-[var(--card)] border border-[var(--line)] grid place-items-center" aria-label="Previous week"><ChevronLeft className="w-5 h-5" /></button>
            <p className="font-semibold text-sm text-[var(--muted)]">{data ? `${pretty(data.start)} – ${pretty(data.end)}` : "..."}</p>
            <button data-testid="recap-next" disabled={end >= todayStr()} onClick={() => setEnd(shiftDate(end, 7) > todayStr() ? todayStr() : shiftDate(end, 7))} className="press w-11 h-11 rounded-xl bg-[var(--card)] border border-[var(--line)] grid place-items-center disabled:opacity-30" aria-label="Next week"><ChevronRight className="w-5 h-5" /></button>
          </div>

          {!data ? (
            <div className="skeleton h-[480px] rounded-[28px]" />
          ) : (
            <div ref={cardRef} data-testid="recap-card" className="fade-in relative overflow-hidden rounded-[28px] p-5 shadow-xl text-white"
              style={{ background: "linear-gradient(160deg, #2A2160 0%, #5B2F7E 55%, #F2753A 130%)" }}>
              <div className="absolute -right-10 -top-10 w-44 h-44 rounded-full bg-white/10" />
              <div className="absolute -left-12 bottom-24 w-36 h-36 rounded-full bg-white/10" />
              <div className="relative">
                <div className="flex items-center gap-2 text-white/85 text-sm font-semibold">
                  <span className="w-7 h-7 rounded-lg bg-white/20 grid place-items-center"><Heart className="w-4 h-4 fill-white" /></span>
                  Kindred · {pretty(data.start)} – {pretty(data.end)}
                </div>
                <h2 className="mt-3 font-display text-3xl font-extrabold leading-tight" data-testid="recap-headline">{headline(data)}</h2>
                <p className="text-white/85 font-semibold">{names}</p>

                <div className="mt-4 grid grid-cols-4 gap-2 text-center" data-testid="recap-together">
                  {[
                    [t.count, "workouts"],
                    [t.minutes, "minutes"],
                    [t.km ? fmt(t.km) : t.all_qualified_days, t.km ? "km" : "team days"],
                    [t.proud, "proud ❤️"],
                  ].map(([n, l]) => (
                    <div key={l} className="rounded-2xl bg-white/15 py-2.5">
                      <p className="font-display text-2xl font-extrabold">{n}</p>
                      <p className="text-[11px] font-semibold text-white/85">{l}</p>
                    </div>
                  ))}
                </div>

                <div className="mt-4 space-y-2.5">
                  {data.people.map((p) => <PersonBlock key={p.id} p={p} color={colorOf(state, p.id)} star={data.star === p.id && data.people.length > 1} />)}
                </div>
                <p className="mt-4 text-center text-xs font-semibold text-white/80">
                  {t.all_qualified_days > 0 ? `${t.all_qualified_days} day${t.all_qualified_days === 1 ? "" : "s"} everyone hit their streak` : "Look after each other ❤️"}
                </p>
              </div>
            </div>
          )}

          <button data-testid="recap-share" disabled={!data || busy} onClick={share}
            className="press w-full h-14 rounded-2xl bg-[var(--terra)] text-white font-display text-lg font-bold flex items-center justify-center gap-2 shadow-md disabled:opacity-40">
            <Share2 className="w-5 h-5" /> {busy ? "Making image..." : "Share or save image"}
          </button>
        </div>
      </SheetContent>
    </Sheet>
  );
};
