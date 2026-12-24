import { formatPct, wordLabel } from './display'
import type { Guess } from './guesses'

interface GuessBarsProps {
  guesses: readonly Guess[]
  /** The word drawn in the accent color; the top guess by default. */
  highlight?: string
}

/** Next-word guesses as bars on a 0–100% scale. The same everywhere on the site. */
export function GuessBars({ guesses, highlight = guesses[0]?.word }: GuessBarsProps) {
  return (
    <ol className="guess-bars">
      {guesses.map((g, i) => (
        <li key={i}>
          <span className="gb-word">{wordLabel(g.word)}</span>
          <span className="gb-track">
            <span className={g.word === highlight ? 'gb-fill accent' : 'gb-fill'} style={{ width: `${g.p * 100}%` }} />
          </span>
          <span className="gb-pct">{formatPct(g.p)}</span>
        </li>
      ))}
    </ol>
  )
}
