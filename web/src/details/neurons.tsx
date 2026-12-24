import { formatNum, rowOf, wordLabel } from '../components/display'
import { dotProduct } from '../engine'
import { useExperiment } from '../pages/experiment'
import { BendChart } from './BendChart'
import { MatMul } from './MatMul'
import { NetworkDiagram } from './NetworkDiagram'
import { Products } from './Products'
import { WordChoice } from './WordChoice'

interface NeuronDetailProps {
  /** The layer, e.g. "block.0.mlp". */
  scope: string
  neuron: number
  onPick(neuron: number): void
}

/** Steps through the neurons: they are too small to tap one by one on a phone. */
function NeuronChoice({ neuron, count, onPick }: { neuron: number; count: number; onPick(neuron: number): void }) {
  return (
    <div className="stepper" role="group" aria-label="Neuron">
      <button type="button" className="btn small" onClick={() => onPick((neuron + count - 1) % count)}>
        Previous
      </button>
      <span>
        Neuron {neuron + 1} of {count}
      </span>
      <button type="button" className="btn small" onClick={() => onPick((neuron + 1) % count)}>
        Next
      </button>
    </div>
  )
}

/** The MLP as a diagram: 16 numbers in, 64 neurons, 16 numbers out. */
export function NetworkDetail({ scope, neuron, onPick }: NeuronDetailProps) {
  const { trace, selected } = useExperiment()
  const row = (id: string) => {
    const e = trace.get(`${scope}.${id}`)
    return rowOf(e.data, e.shape[1], selected)
  }
  return (
    <>
      <WordChoice />
      <NeuronChoice neuron={neuron} count={row('gelu').length} onPick={onPick} />
      <NetworkDiagram
        input={row('norm')}
        neurons={row('gelu')}
        output={row('down')}
        wIn={trace.get(`${scope}.up.weight`).data}
        wOut={trace.get(`${scope}.down.weight`).data}
        picked={neuron}
        onPick={onPick}
      />
      <p className="panel-note">
        Showing neuron {neuron + 1}. Red lines push up, blue lines push down, and thicker lines push harder. The 16 numbers coming out
        are added to the word.
      </p>
    </>
  )
}

/** One neuron: a weighted sum, then the GELU bend. */
export function OneNeuronDetail({ scope, neuron, onPick }: NeuronDetailProps) {
  const { trace, selected } = useExperiment()
  const [up, gelu, bias] = ['up', 'gelu', 'up.bias'].map((id) => trace.get(`${scope}.${id}`))
  const n = up.shape[1]
  const at = selected * n + neuron
  return (
    <>
      <WordChoice />
      <NeuronChoice neuron={neuron} count={n} onPick={onPick} />
      <h3>1. Weigh up the word’s numbers</h3>
      <Products
        dot={dotProduct(trace, `${scope}.up.matmul`, selected, neuron)}
        a={`the 16 numbers for “${wordLabel(trace.tokens[selected])}”`}
        b="the neuron’s 16 learned strengths"
        bias={{ value: bias.data[neuron], result: up.data[at] }}
      />
      <h3>2. Fire, or stay quiet</h3>
      <div className="split even">
        <BendChart before={up.data} after={gelu.data} picked={at} />
        <p>
          The total going in is {formatNum(up.data[at])}, and the neuron gives <b>{formatNum(gelu.data[at])}</b>. High totals pass
          through almost unchanged. Totals below zero are squashed to nearly nothing. This bend (GELU) is what makes a neuron more
          than plain adding and multiplying.
        </p>
      </div>
    </>
  )
}

/** The same step for every word and neuron at once. */
export function NeuronMatrixDetail({ scope, neuron }: Omit<NeuronDetailProps, 'onPick'>) {
  const { trace, selected } = useExperiment()
  return (
    <MatMul
      trace={trace}
      id={`${scope}.up.matmul`}
      labels={['The words’ numbers', 'Learned strengths, one column per neuron', 'Totals, one column per neuron']}
      rowNames={trace.tokens}
      tokens="rows"
      cells={[14, 11, 11]}
      start={{ row: selected, col: neuron }}
      describe={(r, c) => ({ a: `the numbers for “${wordLabel(trace.tokens[r])}”`, b: `the strengths of neuron ${c + 1}` })}
    />
  )
}
