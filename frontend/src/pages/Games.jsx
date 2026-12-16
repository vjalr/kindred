import { useState } from "react";
import { ChevronRight, ArrowLeft } from "lucide-react";
import { useCouple } from "@/lib/CoupleContext";
import { PageHeader } from "./SelfCare";
import { GameSetup } from "@/components/game/GameSetup";
import { GameRound } from "@/components/game/GameRound";
import { MovieManager } from "@/components/game/MovieManager";
import { EmojiGame } from "@/components/game/EmojiGame";
import { Pictionary } from "@/components/game/Pictionary";
import { usePlayers } from "@/components/game/Players";
import { EMOJI_RIDDLES } from "@/lib/emojiRiddles";
import { BrainGame } from "@/components/game/BrainGame";
import { BRAIN_MODES } from "@/lib/brain";

const GAMES = [
  { id: "charades", emoji: "🎭", title: "Dumb Charades", blurb: "Act out movies. No talking!", color: "#F2753A", meta: (s) => `${s.movies_total} movies · scores saved` },
  { id: "brain", emoji: "🧠", title: "Brain games", blurb: "Riddles, maths, patterns, memory & quiz.", color: "#8C7BB8", meta: () => `${BRAIN_MODES.length - 1} games · pass the phone` },
  { id: "emoji", emoji: "🧩", title: "Emoji riddles", blurb: "🧈🪰 = ? Words, idioms, places.", color: "#5B9BD5", meta: () => `${EMOJI_RIDDLES.length} riddles · easy & hard` },
  { id: "pictionary", emoji: "✏️", title: "Pictionary", blurb: "Draw on paper or on the phone.", color: "#78A083", meta: () => "Things, idioms, feelings, science" },
];

const Charades = ({ onBack }) => {
  const { me } = useCouple();
  const players = usePlayers();
  const [view, setView] = useState("setup");
  const [config, setConfig] = useState({ difficulty: "mixed", timer: 60, actor: me });
  return (
    <div className="space-y-6">
      {view === "setup" && (
        <>
          <button data-testid="games-back" onClick={onBack} className="press mt-4 flex items-center gap-2 font-semibold h-11 px-4 rounded-xl bg-[var(--card)] border border-[var(--line)]"><ArrowLeft className="w-4 h-4" /> Games</button>
          <h1 className="text-4xl font-extrabold tracking-tight">Dumb Charades</h1>
          <GameSetup config={config} setConfig={setConfig} players={players} onStart={() => setView("play")} onMovies={() => setView("movies")} />
        </>
      )}
      {view === "play" && <GameRound config={config} players={players.playing} onExit={() => setView("setup")} />}
      {view === "movies" && <div className="pt-4"><MovieManager onBack={() => setView("setup")} /></div>}
    </div>
  );
};

export default function Games({ onSettings }) {
  const { state } = useCouple();
  const [game, setGame] = useState(null);
  const back = () => { setGame(null); window.scrollTo({ top: 0 }); };

  if (game === "charades") return <div data-testid="charades-page"><Charades onBack={back} /></div>;
  if (game === "emoji") return <EmojiGame onBack={back} />;
  if (game === "pictionary") return <Pictionary onBack={back} />;
  if (game === "brain") return <BrainGame onBack={back} />;

  return (
    <div className="space-y-5" data-testid="games-page">
      <PageHeader kicker="Game night" title="Games" onSettings={onSettings} />
      {GAMES.map((g, i) => (
        <button key={g.id} data-testid={`open-game-${g.id}`} onClick={() => { setGame(g.id); window.scrollTo({ top: 0 }); }}
          className="press rise w-full text-left rounded-[28px] p-5 flex items-center gap-4 shadow-md relative overflow-hidden text-white"
          style={{ animationDelay: `${60 + i * 70}ms`, background: `linear-gradient(135deg, ${g.color}, color-mix(in srgb, ${g.color} 60%, #14112B))` }}>
          <span className="absolute -right-6 -bottom-8 text-[110px] opacity-20 select-none" aria-hidden>{g.emoji}</span>
          <span className="w-16 h-16 rounded-2xl bg-white/20 grid place-items-center text-4xl shrink-0">{g.emoji}</span>
          <span className="flex-1 min-w-0 relative">
            <span className="block font-display text-2xl font-extrabold">{g.title}</span>
            <span className="block text-sm text-white/90">{g.blurb}</span>
            <span className="block mt-1 text-xs font-semibold text-white/75">{g.meta(state)}</span>
          </span>
          <ChevronRight className="w-6 h-6 shrink-0 relative" />
        </button>
      ))}
      <p className="text-center text-sm text-[var(--muted)] pt-2">Got a guest tonight? Add them in Brain games, Emoji riddles or Pictionary.</p>
    </div>
  );
}
