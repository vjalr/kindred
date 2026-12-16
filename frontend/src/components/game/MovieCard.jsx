import { Eye, EyeOff } from "lucide-react";

export const MovieCard = ({ movie, revealed, loading, onTap }) => (
  <button
    data-testid="show-movie-card"
    onClick={onTap}
    className={`press w-full min-h-[220px] rounded-3xl p-6 flex flex-col items-center justify-center text-center shadow-lg border-2 ${
      revealed ? "bg-[var(--card)] border-[var(--terra)]" : "bg-[var(--terra)] border-[var(--terra)] text-white"
    }`}
  >
    {revealed && movie ? (
      <>
        <span data-testid="movie-difficulty" className={`rounded-full px-3 py-1 text-xs font-bold uppercase tracking-wider ${movie.difficulty === "easy" ? "bg-[var(--ok-bg)] text-[var(--ok-text)]" : "bg-[var(--warn-bg)] text-[var(--warn-text)]"}`}>{movie.difficulty}</span>
        <span data-testid="movie-title" className="mt-4 font-display text-4xl sm:text-5xl font-extrabold leading-tight break-words">{movie.title}</span>
        <span className="mt-5 flex items-center gap-1 text-sm text-[var(--muted)]"><EyeOff className="w-4 h-4" /> Tap to hide</span>
      </>
    ) : (
      <>
        <Eye className="w-10 h-10" />
        <span className="mt-3 font-display text-2xl font-bold">{loading ? "Picking a movie..." : "Show movie"}</span>
        <span className="mt-1 text-sm text-white/80">Only the actor should look</span>
      </>
    )}
  </button>
);
