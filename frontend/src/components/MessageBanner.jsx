import { useEffect, useRef, useState } from "react";
import { X, Heart, BellRing } from "lucide-react";
import { useCouple } from "@/lib/CoupleContext";
import { api } from "@/lib/api";
import { buzz } from "@/lib/fx";

const Hearts = () => (
  <div className="fixed inset-0 pointer-events-none z-[60] overflow-hidden" data-testid="proud-hearts">
    {Array.from({ length: 14 }).map((_, i) => (
      <Heart
        key={i}
        className="heart-float absolute bottom-10 text-[var(--terra)] fill-[var(--rose)]"
        style={{ left: `${(i * 37) % 95}%`, animationDelay: `${(i % 7) * 0.15}s`, width: 22 + (i % 4) * 8, height: 22 + (i % 4) * 8 }}
      />
    ))}
  </div>
);

export const MessageBanner = () => {
  const { state, base, mutate } = useCouple();
  const [hearts, setHearts] = useState(false);
  const seenProud = useRef(new Set());
  const msgs = state.messages || [];

  useEffect(() => {
    const fresh = msgs.find((m) => m.kind === "proud" && !seenProud.current.has(m.id));
    msgs.forEach((m) => seenProud.current.add(m.id));
    if (fresh) {
      buzz([30, 60, 30, 60, 30]);
      setHearts(true);
      const t = setTimeout(() => setHearts(false), 3200);
      return () => clearTimeout(t);
    }
  }, [msgs]);

  const dismiss = (id) =>
    mutate(() => api.post(`${base}/messages/${id}/seen`), (s) => ({ ...s, messages: s.messages.filter((m) => m.id !== id) }));

  if (!msgs.length) return hearts ? <Hearts /> : null;
  return (
    <>
      {hearts && <Hearts />}
      <div className="sticky top-0 z-30 px-4 pt-3 space-y-2 safe-top" data-testid="message-banner">
        {msgs.slice(0, 3).map((m) => (
          <div
            key={m.id}
            data-testid={`message-${m.id}`}
            className={`rise flex items-center gap-3 rounded-2xl p-4 shadow-lg backdrop-blur-xl border ${
              m.kind === "proud" ? "bg-[var(--rose-bg)] border-[var(--rose)]" : "bg-[var(--water-soft)] border-[var(--water-line)]"
            }`}
          >
            <div className={`w-10 h-10 shrink-0 rounded-full grid place-items-center ${m.kind === "proud" ? "bg-[var(--terra)]" : "bg-[var(--water)]"}`}>
              {m.kind === "proud" ? <Heart className="w-5 h-5 text-white fill-white" /> : <BellRing className="w-5 h-5 text-white" />}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs font-semibold text-[var(--muted)]">{state.names[m.sender] || "Someone"} says</p>
              <p className="font-semibold text-base break-words">{m.text}</p>
            </div>
            <button data-testid={`dismiss-message-${m.id}`} onClick={() => dismiss(m.id)} className="press w-10 h-10 rounded-full grid place-items-center hover:bg-[var(--card-70)]" aria-label="Dismiss">
              <X className="w-5 h-5" />
            </button>
          </div>
        ))}
      </div>
    </>
  );
};
