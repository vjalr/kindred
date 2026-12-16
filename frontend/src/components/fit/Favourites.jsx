import { Star } from "lucide-react";
import { toast } from "sonner";
import { useCouple } from "@/lib/CoupleContext";
import { api, errMsg } from "@/lib/api";

export const useFavourites = () => {
  const { state, me, base, mutate } = useCouple();
  const mine = state.favourites?.[me] || [];
  const toggle = (id) => {
    const on = !mine.includes(id);
    return mutate(() => api.post(`${base}/favourites/${me}`, { routine_id: id, on }), (s) => {
      s.favourites = s.favourites || {};
      const list = s.favourites[me] || [];
      s.favourites[me] = on ? [...list, id] : list.filter((x) => x !== id);
      return s;
    }).then(() => toast.success(on ? "Added to your favourites" : "Removed from favourites")).catch((e) => toast.error(errMsg(e)));
  };
  return { mine, isFav: (id) => mine.includes(id), toggle };
};

export const StarButton = ({ routineId, size = "w-11 h-11" }) => {
  const { isFav, toggle } = useFavourites();
  const on = isFav(routineId);
  return (
    <button
      data-testid={`favourite-${routineId}`}
      aria-pressed={on}
      aria-label={on ? "Remove from favourites" : "Add to favourites"}
      onClick={(e) => { e.stopPropagation(); toggle(routineId); }}
      className={`press ${size} shrink-0 rounded-xl grid place-items-center ${on ? "bg-[var(--warn-bg)]" : "hover:bg-[var(--soft)]"}`}
    >
      <Star className={`w-5 h-5 ${on ? "text-[var(--gold)] fill-[var(--gold)]" : "text-[var(--muted)]"}`} />
    </button>
  );
};
