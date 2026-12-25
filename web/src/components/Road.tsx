import type { CSSProperties, ReactNode } from 'react'

const ROAD_STOPS = ['Start', 'Attention', 'Neurons', 'Attention', 'Neurons'] as const

interface RoadProps {
  /** The stop the word is at. */
  at: number
  /** Makes the stops clickable. */
  onGo?(stop: number): void
  /** The word that travels. */
  children: ReactNode
}

/** The way through both blocks, with a word walking along it. */
export function Road({ at, onGo, children }: RoadProps) {
  return (
    <div className="road" style={{ '--at': at, '--stops': ROAD_STOPS.length - 1 } as CSSProperties}>
      <span className="road-line" />
      <span className="road-line walked" />
      <span className="road-block" style={{ '--from': 1, '--to': 2 } as CSSProperties}>
        Block 1
      </span>
      <span className="road-block" style={{ '--from': 3, '--to': 4 } as CSSProperties}>
        Block 2
      </span>
      <ol>
        {ROAD_STOPS.map((name, i) => (
          <li key={i} className={i <= at ? 'walked' : undefined}>
            {onGo ? (
              <button type="button" onClick={() => onGo(i)} aria-current={i === at ? 'step' : undefined} aria-label={i === 0 ? name : `${name}, block ${i < 3 ? 1 : 2}`}>
                <span className="road-dot" />
                {name}
              </button>
            ) : (
              <>
                <span className="road-dot" />
                {name}
              </>
            )}
          </li>
        ))}
      </ol>
      <span className="road-word">{children}</span>
    </div>
  )
}
