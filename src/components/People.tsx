/** Row of people: the ones needed to open the secret are lit. */
export function People({ total, threshold, lit }: { total: number; threshold: number; lit?: number }) {
  const on = lit ?? threshold;
  return (
    <span className="flex max-w-[11rem] shrink-0 flex-wrap gap-[5px]" aria-hidden="true">
      {Array.from({ length: total }, (_, i) => (
        <span key={i} className={`h-5 w-[7px] border transition-colors ${i < on ? 'border-lamp bg-lamp' : 'border-slate/50'}`} />
      ))}
    </span>
  );
}
