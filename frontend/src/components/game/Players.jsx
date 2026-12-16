import { Check, Trophy, UserPlus, X } from "lucide-react";
import { useState } from "react";
import { useCouple } from "@/lib/CoupleContext";
import { colorOf, memberIds } from "@/lib/people";
import { buzz } from "@/lib/fx";

const GUEST_COLORS = ["#4F8A8B", "#A26769", "#6D597A", "#B56576", "#355070", "#E56B6F"];

// Players for a game night: everyone in the space plus quick guest names.
export const usePlayers = () => {
  const { state } = useCouple();
  const [ids, setIds] = useState(() => memberIds(state));
  const [guests, setGuests] = useState([]); // [{id, name}]
  const all = [...memberIds(state).map((id) => ({ id, name: state.names[id], color: colorOf(state, id) })),
    ...guests.map((g, i) => ({ ...g, color: GUEST_COLORS[i % GUEST_COLORS.length], guest: true }))];
  const playing = all.filter((p) => ids.includes(p.id));
  const toggle = (id) => setIds((cur) => (cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id]));
  const addGuest = (name) => {
    const id = `guest-${Date.now()}`;
    setGuests((g) => [...g, { id, name }]);
    setIds((cur) => [...cur, id]);
  };
  const removeGuest = (id) => { setGuests((g) => g.filter((x) => x.id !== id)); setIds((cur) => cur.filter((x) => x !== id)); };
  return { all, playing, ids, toggle, addGuest, removeGuest };
};

export const PlayersPicker = ({ players, min = 2, allowGuests = true }) => {
  const [name, setName] = useState("");
  const { all, ids, toggle, addGuest, removeGuest } = players;
  return (
    <div className="space-y-3" data-testid="players-picker">
      <div className="flex flex-wrap gap-2">
        {all.map((p) => {
          const on = ids.includes(p.id);
          return (
            <span key={p.id} className={`inline-flex items-center rounded-full border-2 ${on ? "bg-[var(--inkbg)] text-white border-[var(--inkbg)]" : "bg-[var(--card)] border-[var(--line)]"}`}>
              <button data-testid={`player-${p.id}`} onClick={() => { buzz(6); toggle(p.id); }} className="press h-11 pl-3 pr-4 font-semibold flex items-center gap-2">
                <span className="w-4 h-4 rounded-full grid place-items-center" style={{ background: p.color }}>{on && <Check className="w-3 h-3 text-white" strokeWidth={4} />}</span>
                {p.name}
              </button>
              {p.guest && <button onClick={() => removeGuest(p.id)} className="press -ml-2 mr-1 w-8 h-8 rounded-full grid place-items-center opacity-70" aria-label={`Remove ${p.name}`}><X className="w-4 h-4" /></button>}
            </span>
          );
        })}
      </div>
      {allowGuests && (
        <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); if (name.trim()) { addGuest(name.trim().slice(0, 16)); setName(""); } }}>
          <input data-testid="guest-name-input" value={name} onChange={(e) => setName(e.target.value)} maxLength={16} placeholder="Add a guest for tonight"
            className="flex-1 min-w-0 h-12 rounded-2xl bg-[var(--card)] border-2 border-[var(--line)] px-4 font-semibold outline-none focus:border-[var(--terra)]" />
          <button data-testid="add-guest-button" type="submit" disabled={!name.trim()} className="press w-12 h-12 rounded-2xl bg-[var(--card)] border-2 border-[var(--line)] grid place-items-center disabled:opacity-40" aria-label="Add guest"><UserPlus className="w-5 h-5" /></button>
        </form>
      )}
      {ids.length < min && <p className="text-sm text-[var(--terra)] font-semibold">Pick at least {min} players.</p>}
    </div>
  );
};

// Buttons to say who guessed right.
export const WhoGotIt = ({ players, exclude, onPick, noneLabel = "Nobody" }) => (
  <div className="space-y-2" data-testid="who-got-it">
    <p className="text-sm font-semibold text-[var(--muted)] text-center">Who got it?</p>
    <div className="grid grid-cols-2 gap-2">
      {players.filter((p) => p.id !== exclude).map((p) => (
        <button key={p.id} data-testid={`got-it-${p.id}`} onClick={() => onPick(p.id)}
          className="press h-14 rounded-2xl text-white font-display font-bold truncate px-3 shadow-md" style={{ background: p.color }}>{p.name}</button>
      ))}
      <button data-testid="got-it-nobody" onClick={() => onPick(null)} className="press h-14 rounded-2xl bg-[var(--card)] border-2 border-[var(--line)] font-display font-bold">{noneLabel}</button>
    </div>
  </div>
);

export const LocalScores = ({ players, scores, highlight }) => {
  const sorted = [...players].sort((a, b) => (scores[b.id] || 0) - (scores[a.id] || 0));
  const top = sorted.length && scores[sorted[0].id] ? scores[sorted[0].id] : null;
  return (
    <div className="flex gap-2 overflow-x-auto no-scrollbar -mx-1 px-1" data-testid="local-scores">
      {sorted.map((p) => (
        <div key={p.id} className={`shrink-0 rounded-2xl px-3 py-2 border-2 ${highlight === p.id ? "border-[var(--terra)] bg-[var(--card)]" : "border-transparent bg-[var(--card-70)]"}`}>
          <p className="text-xs font-semibold text-[var(--muted)] flex items-center gap-1 max-w-[96px] truncate">
            <span className="w-2 h-2 rounded-full shrink-0" style={{ background: p.color }} />{p.name}
            {top && scores[p.id] === top && <Trophy className="w-3 h-3 text-[var(--gold)] shrink-0" />}
          </p>
          <p key={scores[p.id] || 0} className="pop font-display text-2xl font-extrabold" data-testid={`local-score-${p.id}`}>{scores[p.id] || 0}</p>
        </div>
      ))}
    </div>
  );
};
