export const Segmented = ({ options, value, onChange, testid }) => (
  <div className={`grid gap-2`} style={{ gridTemplateColumns: `repeat(${options.length}, 1fr)` }}>
    {options.map((o) => (
      <button
        key={o.value}
        data-testid={`${testid}-${o.value}`}
        onClick={() => onChange(o.value)}
        className={`press min-h-[56px] rounded-2xl font-display font-bold border-2 px-2 truncate ${
          value === o.value ? "bg-[var(--inkbg)] text-white border-[var(--inkbg)]" : "bg-[var(--card)] border-[var(--line)] text-[var(--ink)]"
        }`}
      >
        {o.label}
      </button>
    ))}
  </div>
);
