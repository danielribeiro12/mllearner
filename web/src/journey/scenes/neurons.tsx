import { useMemo, useState, type CSSProperties } from 'react'
import { divergingColor, maxAbsFinite } from '../../components/colors'
import { formatNum } from '../../components/display'
import { NeuronDots } from '../../components/NeuronDots'
import { usePrefersReducedMotion } from '../../components/usePrefersReducedMotion'
import { neuronResponses } from '../../engine'
import { favouritesOf, themeOf } from '../../pages/neuronThemes'
import { Word } from '../../components/Word'
import { ATE, LAST_THE, rowAt } from '../run'
import type { SceneProps } from '../scene'

const LAYER = 'block.0.mlp'

/** Tap words and watch different neurons fire. */
export function WakeScene({ run, onDone }: SceneProps) {
  const [at, setAt] = useState(LAST_THE)
  const [seen, setSeen] = useState<readonly number[]>([LAST_THE])
  const { story } = run
  const pick = (i: number) => {
    setAt(i)
    if (seen.includes(i)) return
    const next = [...seen, i]
    setSeen(next)
    if (next.length === 3) onDone()
  }
  return (
    <>
      <div className="words">
        {story.tokens.slice(1).map((t, n) => (
          <Word key={n} token={t} position={n + 1} state={n + 1 === at ? 'lit' : undefined} onClick={() => pick(n + 1)} />
        ))}
      </div>
      <div className="field">
        <NeuronDots values={rowAt(story, `${LAYER}.gelu`, at)} />
      </div>
    </>
  )
}

/** Tap a neuron to see which words it reacts to. */
export function LikesScene({ run, onDone }: SceneProps) {
  const [neuron, setNeuron] = useState<number | null>(null)
  const { story, weights } = run
  const responses = useMemo(() => neuronResponses(weights, story.ids, ATE, 0), [weights, story])
  const favourites = neuron === null ? [] : favouritesOf(responses, neuron, story.vocab)
  const max = Math.max(...favourites.map((f) => f.fires), 1e-6)
  const pick = (n: number) => {
    setNeuron(n)
    const theme = themeOf(favouritesOf(responses, n, story.vocab))
    onDone(
      theme ? (
        <>This one has a favorite: {theme.toLowerCase()}. Nobody programmed that. It learned it from examples.</>
      ) : (
        <>This one reacts to a mix of words, as many neurons do. Try another: some clearly prefer actions.</>
      ),
    )
  }
  return (
    <div className="side">
      <div>
        <div className="words">
          <Word token={story.tokens[ATE]} position={ATE} state="lit" />
        </div>
        <NeuronDots values={rowAt(story, `${LAYER}.gelu`, ATE)} picked={neuron ?? undefined} onPick={pick} />
      </div>
      <div className="card">
        {neuron === null ? (
          <p className="empty-note">Its favorite words will show up here.</p>
        ) : (
          <>
            <h2>Neuron {neuron + 1} fires hardest for</h2>
            <ol className="guess-bars" key={neuron}>
              {favourites.map((f) => (
                <li key={f.word}>
                  <span className="gb-word">{f.word}</span>
                  <span className="gb-track">
                    <span className="gb-fill accent" style={{ width: `${(Math.max(0, f.fires) / max) * 100}%` }} />
                  </span>
                  <span className="gb-pct">{Math.max(0, f.fires).toFixed(1)}</span>
                </li>
              ))}
            </ol>
          </>
        )}
      </div>
    </div>
  )
}

const W = 640
const H = 262
const IN_X = 54
const NEURON = { x: 420, y: H / 2, r: 46 }
const TRAVEL_MS = 1100

/** The two neurons compared: the one that fires hardest for "ate", and the one it pushes down most. */
function contrast(totals: Float32Array): readonly [number, number] {
  let [high, low] = [0, 0]
  totals.forEach((v, n) => {
    if (v > totals[high]) high = n
    if (v < totals[low]) low = n
  })
  return [high, low]
}

/** Sixteen numbers travel into one neuron, add up, and it fires or stays quiet. */
export function InsideScene({ run, onDone }: SceneProps) {
  const reduced = usePrefersReducedMotion()
  const { story } = run
  const totals = rowAt(story, `${LAYER}.up`, ATE)
  const outputs = rowAt(story, `${LAYER}.gelu`, ATE)
  const inputs = rowAt(story, `${LAYER}.norm`, ATE)
  const pair = contrast(totals)
  const [which, setWhich] = useState(0)
  const [phase, setPhase] = useState<'ready' | 'sending' | 'landed'>('ready')
  const [tried, setTried] = useState<readonly number[]>([])
  const neuron = pair[which]
  const w = story.get(`${LAYER}.up.weight`)
  const strengths = Float32Array.from(inputs, (_, i) => w.data[i * w.shape[1] + neuron])
  const [maxIn, maxW] = [maxAbsFinite(inputs), maxAbsFinite(strengths)]
  const color = divergingColor(maxIn)
  const y = (i: number) => 10 + (i * (H - 20)) / (inputs.length - 1)
  const fires = totals[neuron] > 0
  const landed = phase === 'landed'

  const land = () => {
    setPhase('landed')
    if (tried.includes(which)) return
    const next = [...tried, which]
    setTried(next)
    if (next.length === 2) onDone()
  }
  const send = () => {
    if (reduced) return land()
    setPhase('sending')
    window.setTimeout(land, TRAVEL_MS + 250)
  }
  return (
    <>
      <div className="segments" role="group" aria-label="Neuron">
        {pair.map((n, i) => (
          <button
            key={n}
            type="button"
            aria-pressed={i === which}
            disabled={phase === 'sending'}
            onClick={() => {
              setWhich(i)
              setPhase('ready')
            }}
          >
            Neuron {n + 1}
          </button>
        ))}
      </div>
      <svg className={`j-neuron ${phase}${landed && fires ? ' fires' : ''}`} viewBox={`0 0 ${W} ${H}`} role="img" aria-label={landed ? `The total is ${formatNum(totals[neuron])}` : 'Sixteen numbers, each connected to one neuron'}>
        {Array.from(strengths, (s, i) => (
          <line key={i} x1={IN_X} y1={y(i)} x2={NEURON.x - NEURON.r} y2={NEURON.y} stroke={s < 0 ? '#2166ac' : '#b2182b'} strokeWidth={0.8 + 5 * (Math.abs(s) / maxW)} strokeOpacity={0.2 + 0.5 * (Math.abs(s) / maxW)} />
        ))}
        {phase === 'sending' &&
          Array.from(inputs, (v, i) => (
            <circle key={i} className="j-packet" cx={IN_X} cy={y(i)} r={6} fill={color(v)} style={{ '--dx': `${NEURON.x - NEURON.r - IN_X}px`, '--dy': `${NEURON.y - y(i)}px`, '--i': i } as CSSProperties} />
          ))}
        {Array.from(inputs, (v, i) => (
          <circle key={i} cx={IN_X} cy={y(i)} r={7} fill={color(v)} stroke="#57534e" strokeWidth={0.8} />
        ))}
        <circle className="j-soma" cx={NEURON.x} cy={NEURON.y} r={NEURON.r} />
        <text className="j-soma-text" x={NEURON.x} y={NEURON.y + 7} textAnchor="middle">
          {landed ? formatNum(totals[neuron]) : 'Σ'}
        </text>
        <line className="j-axon" x1={NEURON.x + NEURON.r} x2={W - 92} y1={NEURON.y} y2={NEURON.y} pathLength={1} />
        <text className="j-out" x={W - 80} y={NEURON.y + 7}>
          {landed ? formatNum(outputs[neuron]) : ''}
        </text>
      </svg>
      <p className="readout" role="status">
        {landed ? (fires ? <>Added up, that is above zero, so it <b>fires</b>.</> : <>Added up, that is below zero, so it stays <b>quiet</b>.</>) : 'Red lines push up, blue lines push down.'}
      </p>
      <button type="button" className="btn primary" onClick={send} disabled={phase === 'sending'} aria-busy={phase === 'sending'}>
        {landed ? 'Send them again' : 'Send the numbers in'}
      </button>
    </>
  )
}
