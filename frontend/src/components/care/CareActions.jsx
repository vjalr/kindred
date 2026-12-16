import { useState } from "react";
import { BellRing, Heart, Send } from "lucide-react";
import { toast } from "sonner";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { useCouple } from "@/lib/CoupleContext";
import { api, errMsg } from "@/lib/api";
import { colorOf, othersOf } from "@/lib/people";
import { buzz } from "@/lib/fx";

const PRESETS = ["Drink water! 💧", "Time for a little walk 🚶", "Go to sleep, it's late 😴", "Eat a proper meal 🍛", "Put the phone down 📵", "Read a few pages 📖", "Take your vitamins 💊"];

const ToPicker = ({ to, setTo, others }) => {
  const { state } = useCouple();
  if (others.length < 2) return null;
  return (
    <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1" data-testid="message-to-picker">
      {["all", ...others].map((p) => (
        <button key={p} data-testid={`message-to-${p}`} onClick={() => setTo(p)}
          className={`press shrink-0 h-10 rounded-full px-4 font-semibold border-2 flex items-center gap-2 ${to === p ? "bg-[var(--inkbg)] text-white border-[var(--inkbg)]" : "bg-[var(--card)] border-[var(--line)]"}`}>
          {p !== "all" && <span className="w-2.5 h-2.5 rounded-full" style={{ background: colorOf(state, p) }} />}
          {p === "all" ? "Everyone" : state.names[p]}
        </button>
      ))}
    </div>
  );
};

export const CareActions = () => {
  const { state, me, base, mutate } = useCouple();
  const others = othersOf(state, me);
  const [sheet, setSheet] = useState(null); // "nudge" | "proud" | null
  const [to, setTo] = useState("all");
  const [custom, setCustom] = useState("");
  const single = others.length === 1;
  const target = single ? others[0] : to;
  const targetName = target === "all" ? "everyone" : state.names[target];

  const send = async (text, kind = "nudge") => {
    buzz(kind === "proud" ? [20, 40, 20] : 15);
    try {
      await mutate(() => api.post(`${base}/messages`, { sender: me, text, kind, to: target }));
      toast.success(kind === "proud" ? `${targetName === "everyone" ? "Everyone" : targetName} will see your love` : `Nudge sent to ${targetName}`);
      setSheet(null); setCustom("");
    } catch (e) { toast.error(errMsg(e)); }
  };

  const proud = () => {
    if (single) send(`Proud of you, ${state.names[others[0]]}! ❤️`, "proud");
    else setSheet("proud");
  };

  if (!others.length) return null;
  return (
    <section className="grid grid-cols-2 gap-3 rise" style={{ animationDelay: "120ms" }}>
      <button data-testid="nudge-button" onClick={() => setSheet("nudge")} className="press min-h-[60px] rounded-2xl bg-[var(--water)] text-white font-display font-bold text-base flex items-center justify-center gap-2 shadow-md">
        <BellRing className="w-5 h-5" /> Nudge
      </button>
      <button data-testid="proud-button" onClick={proud} className="press min-h-[60px] rounded-2xl bg-[var(--rose)] text-[#2C221E] font-display font-bold text-base flex items-center justify-center gap-2 shadow-md">
        <Heart className="w-5 h-5 fill-[var(--terra)] text-[var(--terra)]" /> Proud of you
      </button>

      <Sheet open={!!sheet} onOpenChange={(o) => !o && setSheet(null)}>
        <SheetContent side="bottom" className="rounded-t-3xl bg-[var(--sand)]" data-testid="nudge-sheet">
          <SheetHeader><SheetTitle className="font-display text-2xl text-left">{sheet === "proud" ? "Send some love" : `Nudge ${single ? targetName : ""}`.trim()}</SheetTitle></SheetHeader>
          <div className="mt-4 max-w-md mx-auto space-y-4">
            <ToPicker to={to} setTo={setTo} others={others} />
            {sheet === "proud" ? (
              <button data-testid="proud-send" onClick={() => send(target === "all" ? "Proud of you all! ❤️" : `Proud of you, ${targetName}! ❤️`, "proud")}
                className="press w-full h-14 rounded-2xl bg-[var(--rose)] text-[#2C221E] font-display text-lg font-bold flex items-center justify-center gap-2">
                <Heart className="w-5 h-5 fill-[var(--terra)] text-[var(--terra)]" /> Proud of {target === "all" ? "you all" : targetName}
              </button>
            ) : (
              <>
                <div className="flex flex-wrap gap-2">
                  {PRESETS.map((p, i) => (
                    <button key={p} data-testid={`nudge-preset-${i}`} onClick={() => send(p)} className="press rounded-full bg-[var(--card)] border-2 border-[var(--line)] px-4 py-3 font-semibold hover:border-[var(--water)]">{p}</button>
                  ))}
                </div>
                <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); if (custom.trim()) send(custom.trim()); }}>
                  <input data-testid="nudge-custom-input" value={custom} onChange={(e) => setCustom(e.target.value)} maxLength={120} placeholder="Write your own..." className="flex-1 h-14 rounded-2xl bg-[var(--card)] border-2 border-[var(--line)] px-4 outline-none focus:border-[var(--water)]" />
                  <button data-testid="nudge-custom-send" type="submit" className="press w-14 h-14 rounded-2xl bg-[var(--water)] text-white grid place-items-center" aria-label="Send"><Send className="w-5 h-5" /></button>
                </form>
              </>
            )}
          </div>
        </SheetContent>
      </Sheet>
    </section>
  );
};
