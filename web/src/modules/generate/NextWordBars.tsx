import { formatPct } from '../../components/display'
import type { Sample } from '../../engine'

interface NextWordBarsProps {
  vocab: readonly string[]
  /** At temperature 1 with every word kept: what the model itself says. */
  raw: Sample
  /** After the learner's temperature and top-k. */
  adjusted: Sample
  chosen: number | null
  rows?: number
}

/** The most likely next words: the model's own probability (ghost) and after the settings (solid). */
export function NextWordBars({ vocab, raw, adjusted, chosen, rows = 12 }: NextWordBarsProps) {
  const top = adjusted.ranked.slice(0, rows)
  const max = Math.max(top[0]?.prob ?? 0, raw.ranked[0]?.prob ?? 0, 1e-9)
  return (
    <ol className="next-bars">
      {top.map(({ id, prob, kept }) => (
        <li key={id} className={[kept ? '' : 'dropped', id === chosen ? 'chosen' : ''].join(' ')}>
          <span className="nb-word">{vocab[id]}</span>
          <span className="nb-track">
            <span className="nb-raw" style={{ width: `${(raw.probs[id] / max) * 100}%` }} />
            <span className="nb-fill" style={{ width: `${(prob / max) * 100}%` }} />
          </span>
          <span className="nb-value">{kept ? formatPct(prob) : 'cut'}</span>
          <span className="nb-raw-value">{formatPct(raw.probs[id])}</span>
        </li>
      ))}
    </ol>
  )
}
