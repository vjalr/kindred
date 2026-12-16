export const TimerRing = ({ left, total }) => {
  const r = 54, c = 2 * Math.PI * r;
  const low = left <= 10;
  return (
    <div className="relative w-[132px] h-[132px]" data-testid="timer-ring">
      <svg width="132" height="132" viewBox="0 0 132 132" className="-rotate-90">
        <circle cx="66" cy="66" r={r} stroke="var(--soft)" strokeWidth="10" fill="none" />
        <circle cx="66" cy="66" r={r} stroke={low ? "var(--terra)" : "var(--sage)"} strokeWidth="10" fill="none" strokeLinecap="round"
          strokeDasharray={c} strokeDashoffset={c * (1 - left / total)} style={{ transition: "stroke-dashoffset 1s linear, stroke 300ms ease" }} />
      </svg>
      <span data-testid="timer-value" className={`absolute inset-0 grid place-items-center font-display text-4xl font-extrabold ${low ? "text-[var(--terra)] animate-pulse" : ""}`}>{left}</span>
    </div>
  );
};
