import { useMemo } from 'react'
import { divergingColor, maxAbsFinite } from '../components/colors'

interface NetworkDiagramProps {
  input: Float32Array
  /** The neurons' outputs. */
  neurons: Float32Array
  output: Float32Array
  /** [inputs × neurons] and [neurons × outputs] connection strengths. */
  wIn: Float32Array
  wOut: Float32Array
  picked: number
  onPick(neuron: number): void
}

const W = 720
const TOP = 34
const H = 560
const X = { input: 60, neurons: 360, output: 660 }
const yAt = (i: number, n: number) => TOP + ((i + 0.5) * (H - TOP - 8)) / n
const RED = '#b2182b'
const BLUE = '#2166ac'

/** The feed-forward network as circles and lines. The picked neuron's connections stand out. */
export function NetworkDiagram({ input, neurons, output, wIn, wOut, picked, onPick }: NetworkDiagramProps) {
  const [nIn, n, nOut] = [input.length, neurons.length, output.length]
  // The faint web of all 2,048 connections never changes with the pick, so draw it once.
  const web = useMemo(() => {
    const [a, b] = [maxAbsFinite(wIn), maxAbsFinite(wOut)]
    const lines = []
    for (let j = 0; j < n; j++) {
      for (let i = 0; i < nIn; i++) lines.push(<line key={`i${i}-${j}`} x1={X.input} y1={yAt(i, nIn)} x2={X.neurons} y2={yAt(j, n)} strokeOpacity={0.16 * (Math.abs(wIn[i * n + j]) / a)} />)
      for (let o = 0; o < nOut; o++) lines.push(<line key={`o${j}-${o}`} x1={X.neurons} y1={yAt(j, n)} x2={X.output} y2={yAt(o, nOut)} strokeOpacity={0.16 * (Math.abs(wOut[j * nOut + o]) / b)} />)
    }
    return <g stroke="#57534e">{lines}</g>
  }, [wIn, wOut, n, nIn, nOut])

  const pickedIn = Array.from({ length: nIn }, (_, i) => wIn[i * n + picked])
  const pickedOut = Array.from({ length: nOut }, (_, o) => wOut[picked * nOut + o])
  const line = (w: number, max: number) => ({ stroke: w < 0 ? BLUE : RED, strokeWidth: 0.6 + 4 * (Math.abs(w) / max), strokeOpacity: 0.35 + 0.65 * (Math.abs(w) / max) })
  const [mIn, mOut] = [maxAbsFinite(pickedIn), maxAbsFinite(pickedOut)]
  const color = { input: divergingColor(maxAbsFinite(input)), neurons: divergingColor(maxAbsFinite(neurons)), output: divergingColor(maxAbsFinite(output)) }

  return (
    <svg className="network" viewBox={`0 0 ${W} ${H}`} role="group" aria-label="The network of neurons">
      <text x={X.input - 50} y={18}>{nIn} numbers in</text>
      <text x={X.neurons} y={18} textAnchor="middle">{n} neurons</text>
      <text x={X.output + 50} y={18} textAnchor="end">{nOut} numbers out</text>
      {web}
      {pickedIn.map((w, i) => (
        <line key={`${picked}-${i}`} className="lit" pathLength={1} x1={X.input} y1={yAt(i, nIn)} x2={X.neurons} y2={yAt(picked, n)} {...line(w, mIn)} />
      ))}
      {pickedOut.map((w, o) => (
        <line key={`${picked}-${o}`} className="lit onward" pathLength={1} x1={X.neurons} y1={yAt(picked, n)} x2={X.output} y2={yAt(o, nOut)} {...line(w, mOut)} />
      ))}
      {Array.from(input, (v, i) => (
        <circle key={i} cx={X.input} cy={yAt(i, nIn)} r={9} fill={color.input(v)} />
      ))}
      {Array.from(output, (v, o) => (
        <circle key={o} cx={X.output} cy={yAt(o, nOut)} r={9} fill={color.output(v)} />
      ))}
      {Array.from(neurons, (v, j) => (
        <g key={j} className="nn-neuron" role="button" tabIndex={0} aria-pressed={j === picked} aria-label={`Neuron ${j + 1}`} onClick={() => onPick(j)} onKeyDown={(e) => e.key === 'Enter' && onPick(j)}>
          {/* A wide, invisible target: the dots themselves are small. */}
          <rect x={X.neurons - 50} y={yAt(j, n) - 4} width={100} height={8} fill="transparent" />
          <circle cx={X.neurons} cy={yAt(j, n)} r={j === picked ? 7 : 3.8} fill={color.neurons(v)} />
        </g>
      ))}
    </svg>
  )
}
