import { useEffect, useMemo, useState, type CSSProperties } from 'react'
import { divergingColor } from '../../components/colors'
import { formatPct } from '../../components/display'
import { GuessBars } from '../../components/GuessBars'
import { chanceOf, topGuesses } from '../../components/guesses'
import { encode, forward } from '../../engine'
import { partName, PARTS } from '../../pages/puzzle'
import { PAGES } from '../../pages/routes'
import { useProgress } from '../../store/progress'
import { useGoTo } from '../../app/useGoTo'
import { STORY } from '../run'
import type { SceneProps } from '../scene'

/** Four parts, one of which the model can't do without. Finding it opens the rest of the site. */
export function PuzzleScene({ run, onDone }: SceneProps) {
  const { weights } = run
  const [off, setOff] = useState<string | null>(null)
  const [tried, setTried] = useState<readonly string[]>([])
  // Every outcome is a real forward pass; there are only five, so run them all up front.
  const runs = useMemo(() => {
    const ids = encode(STORY, weights.vocab)
    return new Map([null, ...PARTS.map((p) => p.unit)].map((u) => [u, forward(weights, ids, { knockouts: u ? [u] : [] })]))
  }, [weights])
  const trace = runs.get(off)!
  const [{ word: answer, p: before }] = topGuesses(runs.get(null)!)
  const topWithout = (unit: string) => topGuesses(runs.get(unit)!, 1)[0]
  const survives = (unit: string) => topWithout(unit).word === answer

  const flip = (unit: string) => {
    setOff(off === unit ? null : unit)
    if (!tried.includes(unit)) setTried([...tried, unit])
    if (!survives(unit)) onDone()
  }
  return (
    <div className="side">
      <div className="part-grid">
        {PARTS.map((p) => (
          <button key={p.unit} type="button" role="switch" aria-checked={off !== p.unit} className="part-card" onClick={() => flip(p.unit)}>
            <span className="part-title">
              {partName(p)}
              <span className="switch" aria-hidden />
            </span>
            <span className="part-does">{p.does}</span>
            {tried.includes(p.unit) && (
              <span className={survives(p.unit) ? 'part-result' : 'part-result changed'}>
                Without it: {topWithout(p.unit).word} {formatPct(topWithout(p.unit).p)}
              </span>
            )}
          </button>
        ))}
      </div>
      <div className="card">
        <h2>{STORY} …</h2>
        <GuessBars guesses={topGuesses(trace)} highlight={answer} />
        <p className="panel-note" role="status">
          {off === null
            ? 'All four parts are on.'
            : survives(off)
              ? `Still “${answer}”, down from ${formatPct(before)} to ${formatPct(chanceOf(trace, answer))}. Not this one.`
              : `“${answer}” is gone. It fell from ${formatPct(before)} to ${formatPct(chanceOf(trace, answer))}.`}
        </p>
      </div>
    </div>
  )
}

const CONFETTI = 44

/** The lock opens and the rest of the site appears. */
export function UnlockScene({ onDone }: SceneProps) {
  const unlock = useProgress((s) => s.unlock)
  const goTo = useGoTo()
  useEffect(() => {
    unlock()
    onDone()
    // Once, on arrival.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  const color = divergingColor(1)
  return (
    <>
      <div className="j-confetti" aria-hidden>
        {Array.from({ length: CONFETTI }, (_, i) => (
          // Spread by a fixed pattern: the same squares the numbers were drawn with.
          <span key={i} style={{ background: color(Math.sin(i * 2.4)), '--x': `${(i * 37) % 100}%`, '--i': i % 11, '--turn': `${((i * 97) % 360) + 180}deg` } as CSSProperties} />
        ))}
      </div>
      <svg className="j-lock" viewBox="0 0 80 90" aria-hidden>
        <path className="j-shackle" d="M22 44V28a18 18 0 0 1 36 0v16" />
        <rect x="12" y="42" width="56" height="42" rx="10" />
        <circle cx="40" cy="60" r="5" />
        <path className="j-keyhole" d="M40 62v9" />
      </svg>
      <ul className="j-doors">
        {PAGES.map((p, i) => (
          <li key={p.id} style={{ '--i': i } as CSSProperties}>
            <button type="button" onClick={(e) => goTo(p.path, e.currentTarget)}>
              <b>{p.tab}</b>
              <span>{p.blurb}</span>
            </button>
          </li>
        ))}
      </ul>
    </>
  )
}
