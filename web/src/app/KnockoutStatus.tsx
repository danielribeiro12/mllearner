import { formatPct, rowOf, topK } from '../components/display'
import { unitLabel } from '../components/knockouts'
import type { Trace } from '../engine'

interface KnockoutStatusProps {
  trace: Trace
  baseline: Trace
  knockouts: readonly string[]
  onToggle(unit: string): void
  onClear(): void
}

/** What is switched off, and how the next-word guess changed because of it. */
export function KnockoutStatus({ trace, baseline, knockouts, onToggle, onClear }: KnockoutStatusProps) {
  const v = trace.vocab.length
  const last = trace.tokens.length - 1
  const now = rowOf(trace.get('probs').data, v, last)
  const normal = rowOf(baseline.get('probs').data, v, last)
  const [nowTop] = topK(now, 1)
  const [normalTop] = topK(normal, 1)
  const changed = nowTop !== normalTop
  return (
    <div className="knockout-status" role="status">
      <span className="ko-label">Switched off:</span>
      {knockouts.map((u) => (
        <button key={u} type="button" className="ko-chip" onClick={() => onToggle(u)} title="Switch back on">
          {unitLabel(u)} <span aria-hidden>×</span>
        </button>
      ))}
      <span className={changed ? 'ko-effect changed' : 'ko-effect'}>
        Next word: <b>{trace.vocab[nowTop]}</b> {formatPct(now[nowTop])}
        {changed ? (
          <>
            {' '}
            (normally <b>{trace.vocab[normalTop]}</b> {formatPct(normal[normalTop])}, now {formatPct(now[normalTop])})
          </>
        ) : (
          <> (normally {formatPct(normal[normalTop])})</>
        )}
      </span>
      <button type="button" className="ko-clear" onClick={onClear}>
        Restore all
      </button>
    </div>
  )
}
