import { CHAPTERS, STEPS } from './steps'

interface TrailProps {
  at: number
  /** The furthest step that is open. */
  open: number
  onGo(index: number): void
}

/** The path so far: a stone per step, grouped by chapter. Stones ahead are still locked. */
export function Trail({ at, open, onGo }: TrailProps) {
  return (
    <nav className="trail" aria-label="Journey">
      {CHAPTERS.map((c, chapter) => (
        <span key={c.name} className={STEPS[at].chapter === chapter ? 'trail-chapter now' : 'trail-chapter'}>
          {STEPS.map((s, i) =>
            s.chapter === chapter ? (
              <button key={s.id} type="button" className={i < at ? 'walked' : undefined} aria-current={i === at ? 'step' : undefined} disabled={i > open} aria-label={`Step ${i + 1}: ${i > open ? 'locked' : s.title}`} title={i > open ? 'Still locked' : s.title} onClick={() => onGo(i)} />
            ) : null,
          )}
        </span>
      ))}
    </nav>
  )
}
