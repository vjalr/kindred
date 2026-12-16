import { useEffect, useState } from "react";
import { ArrowLeft, Plus, Trash2, Search } from "lucide-react";
import { toast } from "sonner";
import { useCouple } from "@/lib/CoupleContext";
import { api, errMsg } from "@/lib/api";
import { Segmented } from "./Segmented";

export const MovieManager = ({ onBack }) => {
  const { base, refresh } = useCouple();
  const [movies, setMovies] = useState(null);
  const [title, setTitle] = useState("");
  const [difficulty, setDifficulty] = useState("easy");
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("all");

  const load = () => api.get(`${base}/movies`).then(({ data }) => setMovies(data)).catch((e) => toast.error(errMsg(e)));
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { load(); }, []);

  const add = async (e) => {
    e.preventDefault();
    if (!title.trim()) return;
    try {
      await api.post(`${base}/movies`, { title: title.trim(), difficulty });
      toast.success(`Added "${title.trim()}"`);
      setTitle(""); load(); refresh();
    } catch (err) { toast.error(errMsg(err)); }
  };

  const remove = async (m) => {
    setMovies((list) => list.filter((x) => x.id !== m.id));
    try { await api.delete(`${base}/movies/${m.id}`); refresh(); }
    catch (err) { toast.error(errMsg(err)); load(); }
  };

  const shown = (movies || []).filter((m) => (filter === "all" || m.difficulty === filter) && m.title.toLowerCase().includes(query.toLowerCase()));

  return (
    <div className="space-y-5" data-testid="movie-manager">
      <button data-testid="movies-back-button" onClick={onBack} className="press flex items-center gap-2 font-semibold h-11 px-4 rounded-xl bg-[var(--card)] border border-[var(--line)]"><ArrowLeft className="w-4 h-4" /> Back to game</button>

      <form onSubmit={add} className="rounded-3xl bg-[var(--card)] border border-[var(--line)] p-4 space-y-3 shadow-sm">
        <p className="font-display text-lg font-bold">Add a movie</p>
        <input data-testid="add-movie-title-input" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={80} placeholder="Movie title"
          className="w-full h-14 rounded-2xl bg-[var(--sand)] border-2 border-[var(--line)] px-4 text-lg font-semibold outline-none focus:border-[var(--terra)]" />
        <Segmented testid="add-movie-difficulty" value={difficulty} onChange={setDifficulty} options={[{ value: "easy", label: "Easy" }, { value: "hard", label: "Hard" }]} />
        <button data-testid="add-movie-submit" type="submit" className="press w-full h-14 rounded-2xl bg-[var(--terra)] text-white font-display font-bold flex items-center justify-center gap-2"><Plus className="w-5 h-5" /> Add movie</button>
      </form>

      <div className="space-y-3">
        <div className="relative">
          <Search className="w-5 h-5 absolute left-4 top-1/2 -translate-y-1/2 text-[var(--muted)]" />
          <input data-testid="movie-search-input" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search movies"
            className="w-full h-12 rounded-2xl bg-[var(--card)] border border-[var(--line)] pl-12 pr-4 outline-none focus:border-[var(--terra)]" />
        </div>
        <Segmented testid="movie-filter" value={filter} onChange={setFilter} options={[{ value: "all", label: "All" }, { value: "easy", label: "Easy" }, { value: "hard", label: "Hard" }]} />
        <p className="text-sm text-[var(--muted)]" data-testid="movie-count">{movies ? `${shown.length} movie${shown.length === 1 ? "" : "s"}` : "Loading..."}</p>
        <ul className="space-y-2">
          {shown.map((m) => (
            <li key={m.id} data-testid={`movie-item-${m.id}`} className="flex items-center gap-3 rounded-2xl bg-[var(--card)] border border-[var(--line)] pl-4 pr-2 py-2">
              <span className="flex-1 font-semibold break-words">{m.title}</span>
              <span className={`text-xs font-bold uppercase rounded-full px-2 py-1 ${m.difficulty === "easy" ? "bg-[var(--ok-bg)] text-[var(--ok-text)]" : "bg-[var(--warn-bg)] text-[var(--warn-text)]"}`}>{m.difficulty}</span>
              <button data-testid={`delete-movie-${m.id}`} onClick={() => remove(m)} className="press w-11 h-11 rounded-xl text-red-500 hover:bg-red-50 grid place-items-center" aria-label={`Delete ${m.title}`}><Trash2 className="w-5 h-5" /></button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
};
