import { useState } from 'react'
import { maxAbsFinite } from '../components/colors'
import { rowOf, wordLabel } from '../components/display'
import { NumberStrip } from '../components/NumberStrip'
import { useExperiment } from '../pages/experiment'
import { partName, PARTS } from '../pages/puzzle'
import { StripRows } from './StripRows'
import { WordChoice } from './WordChoice'

/** Pick one of the model's four parts. */
function PartChoice({ value, onChange }: { value: number; onChange(i: number): void }) {
  return (
    <div className="segments wrap" role="group" aria-label="Part">
      {PARTS.map((p, i) => (
        <button key={p.unit} type="button" aria-pressed={i === value} onClick={() => onChange(i)}>
          {partName(p)}
        </button>
      ))}
    </div>
  )
}

/** Skip connection: what a part makes is added to the word's numbers, not swapped in. */
export function AddingDetail() {
  const { trace, selected } = useExperiment()
  const [part, setPart] = useState(0)
  const p = PARTS[part]
  const after = trace.get(`${p.unit}.residual`)
  const [before, update] = after.inputs.map((id) => trace.get(id))
  const word = wordLabel(trace.tokens[selected])
  const name = partName(p).toLowerCase()
  return (
    <>
      <WordChoice />
      <PartChoice value={part} onChange={setPart} />
      <StripRows
        rows={[
          { name: `“${word}” before`, values: rowOf(before.data, before.shape[1], selected) },
          { op: '+', name: `what ${name} adds`, values: rowOf(update.data, update.shape[1], selected) },
          { op: '=', name: `“${word}” after`, values: rowOf(after.data, after.shape[1], selected) },
        ]}
      />
      <p className="panel-note">The old numbers stay in the mix, so later parts can still use what earlier parts found. That helps models stack many blocks.</p>
    </>
  )
}

/** LayerNorm: every word's numbers are brought to a similar size before a part reads them. */
export function SteadyDetail() {
  const { trace, selected } = useExperiment()
  const [part, setPart] = useState(0)
  const out = trace.get(`${PARTS[part].unit}.norm`)
  const input = trace.get(out.inputs[0])
  const width = out.shape[1]
  const strips = (e: typeof out) => {
    // One scale for the whole grid, so size differences between words show.
    const maxAbs = maxAbsFinite(e.data)
    return trace.tokens.map((t, i) => (
      <div key={i} className={i === selected ? 'strip-row lit' : 'strip-row'}>
        <span className="word-name">{wordLabel(t)}</span>
        <NumberStrip values={rowOf(e.data, width, i)} maxAbs={maxAbs} label={`Numbers for ${wordLabel(t)}`} />
      </div>
    ))
  }
  return (
    <>
      <PartChoice value={part} onChange={setPart} />
      <div className="split even">
        <div>
          <h3>Before: from {spread(input.data)}</h3>
          {strips(input)}
        </div>
        <div>
          <h3>After: from {spread(out.data)}</h3>
          {strips(out)}
        </div>
      </div>
      <p className="panel-note">
        For each word, it subtracts the average of the 16 numbers and divides by how spread out they are. Then it applies a small
        stretch and shift that the model learned.
      </p>
    </>
  )
}

function spread(data: Float32Array): string {
  const f = (v: number) => v.toFixed(1).replace('-', '−')
  return `${f(Math.min(...data))} to ${f(Math.max(...data))}`
}
