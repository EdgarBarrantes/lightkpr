import { patternColors, setCode } from '../lib/pattern';

/** The set's colour pattern: every share of one secret shows the same one. */
export function SetPattern({ setId, showCode = true }: { setId: string; showCode?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2" title="Shares of the same secret have the same pattern">
      <span className="flex gap-[3px]" aria-hidden="true">
        {patternColors(setId).map((c, i) => (
          <span key={i} className="h-3 w-3 rounded-[3px]" style={{ background: c }} />
        ))}
      </span>
      {showCode && <span className="font-mono text-xs text-slate">Set {setCode(setId)}</span>}
    </span>
  );
}
