import { useEffect, useMemo, useState, type CSSProperties } from 'react'
import { maxAbsFinite, tokenColor } from '../../components/colors'
import { formatNum, formatPct, rowOf, wordLabel } from '../../components/display'
import { GuessBars } from '../../components/GuessBars'
import { topOf } from '../../components/guesses'
import { NumberGrid } from '../../components/NumberGrid'
import { NumberStrip } from '../../components/NumberStrip'
import { useIsNarrow } from '../../components/useIsNarrow'
import { usePrefersReducedMotion } from '../../components/usePrefersReducedMotion'
import { blend, dotProduct } from '../../engine'
import { ArcRow } from '../parts/ArcRow'
import { NumberCells } from '../parts/NumberCells'
import { Word } from '../parts/Word'
import { ATE, LAST_THE, rowAt } from '../run'
import type { SceneProps } from '../scene'

const HEAD = 'block.0.attn.head.0'

const CARDS = [
  { key: 'q', name: 'Query', what: 'What am I looking for?' },
  { key: 'k', name: 'Key', what: 'What can others find me by?' },
  { key: 'v', name: 'Value', what: 'What do I hand over?' },
] as const

/** Query, key and value are dealt to every word, one kind at a time. */
export function CardsScene({ run, onDone }: SceneProps) {
  const [made, setMade] = useState(0)
  const { story } = run
  const deal = () => {
    setMade(made + 1)
    if (made + 1 === CARDS.length) onDone()
  }
  return (
    <>
      <div className="j-deal">
        <span />
        {story.tokens.map((t, i) => (
          <Word key={i} token={t} position={i} />
        ))}
        {CARDS.map((c, r) => {
          const e = story.get(`${HEAD}.${c.key}`)
          const maxAbs = maxAbsFinite(e.data)
          return [
            <span key={c.key} className={r < made ? 'j-deal-name' : 'j-deal-name waiting'}>
              <b>{c.name}</b> {c.what}
            </span>,
            ...story.tokens.map((t, i) =>
              r < made ? (
                <span key={`${c.key}${i}`} className="j-deal-card" style={{ '--i': i, borderColor: tokenColor(i) } as CSSProperties}>
                  <NumberStrip values={rowAt(story, e.id, i)} maxAbs={maxAbs} label={`${c.name} of ${wordLabel(t)}`} />
                </span>
              ) : (
                <span key={`${c.key}${i}`} className="j-deal-slot" />
              ),
            ),
          ]
        })}
      </div>
      <button type="button" className="btn primary" onClick={deal} disabled={made === CARDS.length}>
        {made < CARDS.length ? `Make the ${['queries', 'keys', 'values'][made]}` : 'All three made'}
      </button>
    </>
  )
}

const PAIR_MS = 320

/** One query against one key: multiply pair by pair while the total runs. */
export function MatchScene({ run, onDone }: SceneProps) {
  const reduced = usePrefersReducedMotion()
  const { story } = run
  const [key, setKey] = useState(ATE)
  const [step, setStep] = useState(0)
  const [running, setRunning] = useState(false)
  const [scored, setScored] = useState<readonly number[]>([])
  const { terms, sum } = useMemo(() => dotProduct(story, `${HEAD}.scores`, LAST_THE, key), [story, key])
  const finished = step === terms.length
  const word = (i: number) => `“${wordLabel(story.tokens[i])}”`

  const finish = () => {
    setStep(terms.length)
    setRunning(false)
    if (scored.includes(key)) return
    const next = [...scored, key]
    setScored(next)
    if (next.length === 2) onDone()
  }
  useEffect(() => {
    if (!running) return
    const timer = window.setTimeout(() => (step + 1 >= terms.length ? finish() : setStep(step + 1)), PAIR_MS)
    return () => window.clearTimeout(timer)
  })
  const start = () => {
    if (reduced) return finish()
    setStep(0)
    setRunning(true)
  }
  const choose = (i: number) => {
    setKey(i)
    setRunning(false)
    setStep(scored.includes(i) ? terms.length : 0)
  }
  const totals = scored.map((k) => ({ k, sum: dotProduct(story, `${HEAD}.scores`, LAST_THE, k).sum })).sort((a, b) => b.sum - a.sum)

  return (
    <>
      <div className="j-words small">
        <span className="j-aside">Whose key?</span>
        {story.tokens.map((t, i) => (
          <Word key={i} token={t} position={i} state={i === key ? 'lit' : undefined} onClick={() => choose(i)} label={`Key of ${wordLabel(t)}, word ${i}`} />
        ))}
      </div>
      <div className="j-card j-match">
        <NumberCells label={<>query of the last {word(LAST_THE)}</>} values={terms.map((t) => t.a)} active={running ? step : undefined} />
        <span className="mm-op">×</span>
        <NumberCells label={<>key of {word(key)}</>} values={terms.map((t) => t.b)} active={running ? step : undefined} />
        <span className="mm-op">=</span>
        <NumberCells label="multiplied" values={terms.map((t) => t.product)} shown={step} />
        <p className="j-total" role="status">
          {finished ? 'Score' : 'Added up so far'} <b className={finished ? 'pop' : undefined}>{formatNum(finished ? sum : step === 0 ? 0 : terms[step - 1].total)}</b>
        </p>
      </div>
      <div className="j-row">
        <button type="button" className="btn primary" onClick={start} disabled={running} aria-busy={running}>
          {finished ? 'Play it again' : 'Multiply and add up'}
        </button>
        {totals.length > 0 && (
          <p className="j-board">
            {totals.map(({ k, sum: s }, i) => (
              <span key={k} className={i === 0 && totals.length > 1 ? 'j-board-item best' : 'j-board-item'}>
                {wordLabel(story.tokens[k])} <b>{formatNum(s)}</b>
              </span>
            ))}
          </p>
        )}
      </div>
    </>
  )
}

/** Queries × keys: the whole table of scores fills in one go. */
export function GridScene({ run, onDone }: SceneProps) {
  const narrow = useIsNarrow()
  const [filled, setFilled] = useState(false)
  const [pick, setPick] = useState({ row: LAST_THE, col: ATE })
  const { story } = run
  const T = story.tokens.length
  const [q, k, s] = ['q', 'k', 'scores'].map((x) => story.get(`${HEAD}.${x}`))
  const d = q.shape[1]
  const keys = new Float32Array(d * T)
  for (let i = 0; i < T; i++) for (let c = 0; c < d; c++) keys[c * T + i] = k.data[i * d + c]
  const cell = narrow ? 13 : 30
  return (
    <>
      <div className="matmul j-matmul">
        <NumberGrid label="Queries" data={q.data} rows={T} cols={d} rowNames={story.tokens} tokens="rows" cell={cell} litRow={filled ? pick.row : undefined} />
        <span className="mm-op">×</span>
        <NumberGrid label="Keys" data={keys} rows={d} cols={T} colNames={story.tokens} tokens="cols" cell={cell} litCol={filled ? pick.col : undefined} />
        <span className="mm-op">=</span>
        <NumberGrid label="Scores" data={s.data} rows={T} cols={T} rowNames={story.tokens} colNames={story.tokens} tokens="both" cell={narrow ? 24 : cell} revealed={filled} picked={filled ? pick : undefined} onPick={filled ? (row, col) => setPick({ row, col }) : undefined} />
      </div>
      {filled ? (
        <p className="j-total" role="status">
          query of “{wordLabel(story.tokens[pick.row])}” × key of “{wordLabel(story.tokens[pick.col])}” = <b>{formatNum(s.data[pick.row * T + pick.col])}</b>
        </p>
      ) : (
        <button
          type="button"
          className="btn primary"
          onClick={() => {
            setFilled(true)
            onDone()
          }}
        >
          Work out all {T * T} scores
        </button>
      )}
    </>
  )
}

/** The causal mask: words that come later are covered up. */
export function MaskScene({ run, onDone }: SceneProps) {
  const [covered, setCovered] = useState(false)
  const { story } = run
  const T = story.tokens.length
  const scores = story.get(`${HEAD}.scores`).data
  return (
    <>
      <div className={covered ? 'j-table covered' : 'j-table'} style={{ '--cols': T } as CSSProperties}>
        <span className="j-aside">looks at →</span>
        {story.tokens.map((t, c) => (
          <Word key={c} token={t} position={c} />
        ))}
        {story.tokens.map((t, r) => [
          <Word key={`r${r}`} token={t} position={r} travels={false} />,
          ...story.tokens.map((_, c) => (
            <span key={`${r}-${c}`} className={`j-table-cell${c > r ? ' later' : ''}${r === ATE && c === LAST_THE ? ' culprit' : ''}`} style={{ '--i': r + c } as CSSProperties}>
              <span>{scores[r * T + c].toFixed(1).replace('-', '−')}</span>
            </span>
          )),
        ])}
      </div>
      <button
        type="button"
        className="btn primary"
        disabled={covered}
        onClick={() => {
          setCovered(true)
          onDone()
        }}
      >
        {covered ? 'Later words are covered' : 'Cover the later words'}
      </button>
    </>
  )
}

/** Scores are shrunk, then turned into shares of 100%: the numbers on the arrows. */
export function PercentScene({ run, onDone }: SceneProps) {
  const [phase, setPhase] = useState(0)
  const { story } = run
  const row = (id: string) => rowAt(story, `${HEAD}.${id}`, LAST_THE)
  const [scores, scaled, shares] = [row('scores'), row('scaled'), row('weights')]
  const divisor = Math.sqrt(story.get(`${HEAD}.k`).shape[1])
  const next = () => {
    setPhase(phase + 1)
    if (phase === 1) onDone()
  }
  return (
    <>
      <div className={phase === 2 ? 'j-shares open' : 'j-shares'}>
        <ol className="j-share-list">
          {story.tokens.map((t, i) => (
            <li key={i}>
              <Word token={t} position={i} />
              <span className="gb-track">
                <span className="gb-fill" style={{ width: phase === 2 ? `${shares[i] * 100}%` : 0, background: tokenColor(i) }} />
              </span>
              <b key={phase} className="pop">
                {phase === 2 ? formatPct(shares[i]) : formatNum((phase === 0 ? scores : scaled)[i])}
              </b>
            </li>
          ))}
        </ol>
        {phase === 2 && (
          <div className="rise">
            <ArcRow trace={story} heads={[0]} reader={LAST_THE} travels={false} />
          </div>
        )}
      </div>
      <button type="button" className="btn primary" onClick={next} disabled={phase === 2}>
        {phase === 0 ? `First, shrink them (divide by ${divisor.toFixed(2)})` : 'Turn them into percentages'}
      </button>
    </>
  )
}

/** Every value counts for its share, and the shares are added up. */
export function BlendScene({ run, onDone }: SceneProps) {
  const [phase, setPhase] = useState(0)
  const { story } = run
  const parts = useMemo(() => blend(story, HEAD, LAST_THE), [story])
  const out = rowAt(story, `${HEAD}.out`, LAST_THE)
  const maxAbs = Math.max(...parts.map((p) => maxAbsFinite(p.value)))
  const next = () => {
    setPhase(phase + 1)
    if (phase === 1) onDone()
  }
  return (
    <>
      <div className={`j-blend phase-${phase}`}>
        {parts.map((p) => (
          <div key={p.position} className="j-blend-row" style={{ '--i': p.position } as CSSProperties}>
            <Word token={story.tokens[p.position]} position={p.position} />
            <span className="j-blend-share">{formatPct(p.share)}</span>
            <NumberStrip values={phase === 0 ? p.value : p.part} maxAbs={maxAbs} label={`${phase === 0 ? 'Value' : 'Share of the value'} of ${wordLabel(story.tokens[p.position])}`} />
          </div>
        ))}
        <div className={phase === 2 ? 'j-blend-row result unroll' : 'j-blend-row result waiting'}>
          <span className="j-blend-name">picked up by the last “the”</span>
          {phase === 2 ? <NumberStrip values={out} maxAbs={maxAbs} label="What the last word picked up" /> : <span className="j-waiting" />}
        </div>
      </div>
      <button type="button" className="btn primary" onClick={next} disabled={phase === 2}>
        {phase === 0 ? 'Give each value its share' : 'Add them up'}
      </button>
    </>
  )
}

/** The find is added to the word, and the guess changes at once. */
export function AddScene({ run, onDone }: SceneProps) {
  const [added, setAdded] = useState(false)
  const { story } = run
  const rows = [
    { op: '', name: 'the last “the”', id: 'embed.out' },
    { op: '+', name: 'what attention found', id: 'block.0.attn.proj' },
    { op: '=', name: '“the”, now with clues', id: 'block.0.attn.residual' },
  ]
  const maxAbs = Math.max(...rows.map((r) => maxAbsFinite(rowAt(story, r.id, LAST_THE))))
  const lens = (point: string) => topOf(rowOf(story.get(`lens.${point}.probs`).data, story.vocab.length, LAST_THE), story.vocab, 4)
  const [before, after] = [lens('embed'), lens('block.0.attn')]
  return (
    <div className="j-side">
      <div>
        <div className="j-sum">
          {rows.map((r, i) => (
            <div key={r.id} className="j-sum-row">
              <span className="mm-op">{r.op}</span>
              <span>{r.name}</span>
              {i < 2 || added ? (
                <div className={i === 2 ? 'unroll' : undefined}>
                  <NumberStrip values={rowAt(story, r.id, LAST_THE)} maxAbs={maxAbs} label={r.name} />
                </div>
              ) : (
                <span className="j-waiting" />
              )}
            </div>
          ))}
        </div>
        <button
          type="button"
          className="btn primary"
          disabled={added}
          onClick={() => {
            setAdded(true)
            onDone(
              <>
                One look back, and the best guess jumps from “{before[0].word}” to “{after[0].word}”.
              </>,
            )
          }}
        >
          {added ? 'Added' : 'Add it to the word'}
        </button>
      </div>
      <div className="j-card">
        <h2>The model’s guess {added ? 'now' : 'without any clues'}</h2>
        <GuessBars guesses={added ? after : before} />
      </div>
    </div>
  )
}

