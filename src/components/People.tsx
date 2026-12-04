/** Row of people: the ones needed to open the secret are lit. */
export function People({ total, threshold, lit }: { total: number; threshold: number; lit?: number }) {
  const on = lit ?? threshold;
  return (
    <span className="flex max-w-[11rem] shrink-0 flex-wrap gap-1.5" aria-hidden="true">
      {Array.from({ length: total }, (_, i) => (
        <svg key={i} viewBox="0 0 20 24" className={`h-6 w-5 transition-colors ${i < on ? 'text-lamp' : 'text-fog'}`}>
          <circle cx="10" cy="6.5" r="5" fill="currentColor" />
          <path d="M1 23c0-6 4-9.5 9-9.5s9 3.5 9 9.5z" fill="currentColor" />
        </svg>
      ))}
    </span>
  );
}
