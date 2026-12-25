import { useState } from 'react'
import { formatPct, topK } from '../../components/display'
import { ArcRow } from '../../components/ArcRow'
import { LAST_THE, rowAt } from '../run'
import type { SceneProps } from '../scene'

/** The visitor points at the clues, then sees where the model looks. */
export function LookBackScene({ run, onDone }: SceneProps) {
  const [picks, setPicks] = useState<readonly number[]>([])
  const looked = picks.length === 2
  const pick = (i: number) => {
    if (looked || i === LAST_THE) return
    const next = picks.includes(i) ? picks.filter((p) => p !== i) : [...picks, i]
    setPicks(next)
    if (next.length < 2) return
    const [first, second] = topK(rowAt(run.story, 'block.0.attn.head.0.weights', LAST_THE), 2)
    const word = (p: number) => `“${run.story.tokens[p]}”`
    const same = next.includes(first) && next.includes(second)
    onDone(
      <>
        {same ? 'Exactly where the model looks' : 'The model looks somewhere else'}: hardest at {word(first)}, then {word(second)}. This looking back is called{' '}
        <b>attention</b>.
      </>,
    )
  }
  return <ArcRow trace={run.story} heads={[0]} from={1} reader={looked ? LAST_THE : null} picked={looked ? [] : picks} onPick={pick} />
}

/** How many words to try before the graph counts as explored. */
const ENOUGH = 3

/** The attention graph, drawn word by word by the visitor. */
export function GraphScene({ run, onDone }: SceneProps) {
  const [reader, setReader] = useState<number | null>(null)
  const [seen, setSeen] = useState<readonly number[]>([])
  const pick = (i: number) => {
    setReader(i)
    if (seen.includes(i)) return
    const next = [...seen, i]
    setSeen(next)
    if (next.length === ENOUGH) onDone()
  }
  return <ArcRow trace={run.story} heads={[0]} reader={reader} seen={seen} onPick={pick} />
}

const VIEWS = [
  { name: 'Head 1', heads: [0] },
  { name: 'Head 2', heads: [1] },
  { name: 'Both', heads: [0, 1] },
] as const

/** Two heads, one sentence: each looks for something else. */
export function HeadsScene({ run, onDone }: SceneProps) {
  const [view, setView] = useState(0)
  const top = (h: number) => {
    const row = rowAt(run.other, `block.0.attn.head.${h}.weights`, LAST_THE)
    const [k] = topK(row, 1)
    return { word: run.other.tokens[k], share: formatPct(row[k]) }
  }
  return (
    <>
      <div className="segments" role="group" aria-label="Head">
        {VIEWS.map((v, i) => (
          <button
            key={v.name}
            type="button"
            aria-pressed={i === view}
            onClick={() => {
              setView(i)
              if (i > 0) {
                onDone(
                  <>
                    Head 1 finds what happened: “{top(0).word}” ({top(0).share}). Head 2 finds who did it: “{top(1).word}” ({top(1).share}).
                  </>,
                )
              }
            }}
          >
            {v.name}
          </button>
        ))}
      </div>
      <ArcRow trace={run.other} heads={VIEWS[view].heads} reader={LAST_THE} roomForBoth />
    </>
  )
}

