interface Props {
  label: string;
  value: number;
  min: number;
  max: number;
  onChange: (n: number) => void;
}

export function Stepper({ label, value, min, max, onChange }: Props) {
  const btn =
    'h-10 w-10 rounded-full border border-fog bg-card text-xl leading-none text-ink hover:border-sea disabled:opacity-40 disabled:hover:border-fog';
  return (
    <div className="flex items-center justify-between gap-4">
      <span className="text-ink">{label}</span>
      <span className="flex items-center gap-3">
        <button type="button" className={btn} onClick={() => onChange(value - 1)} disabled={value <= min} aria-label={`Fewer: ${label}`}>
          −
        </button>
        <output className="w-7 text-center font-display text-2xl font-semibold tabular-nums" aria-live="polite">
          {value}
        </output>
        <button type="button" className={btn} onClick={() => onChange(value + 1)} disabled={value >= max} aria-label={`More: ${label}`}>
          +
        </button>
      </span>
    </div>
  );
}
