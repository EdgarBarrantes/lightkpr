interface Props {
  label: string;
  value: number;
  min: number;
  max: number;
  onChange: (n: number) => void;
}

export function Stepper({ label, value, min, max, onChange }: Props) {
  const btn =
    'h-10 w-10 border border-ink/25 bg-transparent text-xl leading-none text-ink hover:border-ink disabled:opacity-35 disabled:hover:border-ink/25';
  return (
    <div className="flex items-center justify-between gap-4">
      <span className="text-ink">{label}</span>
      <span className="flex items-center gap-3">
        <button type="button" className={btn} onClick={() => onChange(value - 1)} disabled={value <= min} aria-label={`Fewer: ${label}`}>
          −
        </button>
        <output className="w-7 text-center font-display text-[1.7rem] font-normal tabular-nums" aria-live="polite">
          {value}
        </output>
        <button type="button" className={btn} onClick={() => onChange(value + 1)} disabled={value >= max} aria-label={`More: ${label}`}>
          +
        </button>
      </span>
    </div>
  );
}
