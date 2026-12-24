import { CHAPTERS, STEPS } from './steps'

interface StepListProps {
  at: number
  open: number
  onGo(index: number): void
  onUnlock(): void
  onStartOver(): void
  unlocked: boolean
}

const Lock = () => (
  <svg width="13" height="14" viewBox="0 0 13 14" role="img" aria-label="Locked">
    <path d="M3.5 6.5V4a3 3 0 0 1 6 0v2.5" fill="none" stroke="currentColor" strokeWidth="1.6" />
    <rect x="1.5" y="6" width="10" height="7.5" rx="1.8" fill="currentColor" />
  </svg>
)

/** Every step by name, for jumping back, plus the two ways to change your progress. */
export function StepList({ at, open, onGo, onUnlock, onStartOver, unlocked }: StepListProps) {
  return (
    <>
      <div className="step-list">
        {CHAPTERS.map((c, chapter) => (
          <section key={c.name}>
            <h3>{c.name}</h3>
            <ol>
              {STEPS.map((s, i) =>
                s.chapter === chapter ? (
                  <li key={s.id}>
                    <button type="button" disabled={i > open} aria-current={i === at ? 'step' : undefined} onClick={() => onGo(i)}>
                      <span>{i + 1}</span> {s.title}
                      {i > open && <Lock />}
                    </button>
                  </li>
                ) : null,
              )}
            </ol>
          </section>
        ))}
      </div>
      <p className="step-list-foot">
        <button type="button" className="link" onClick={onStartOver}>
          Start over
        </button>
        {!unlocked && (
          <button type="button" className="link" onClick={onUnlock}>
            Skip the journey and open everything
          </button>
        )}
      </p>
    </>
  )
}
