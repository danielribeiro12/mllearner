import { TensorGrid } from '../../components/TensorGrid'
import { Eq, Sym } from '../shared/Eq'
import type { VizProps } from '../types'
import { axisLabels, cellSizeFor } from './opInfo'

const GLYPH: Record<string, string> = { add: '+', concat: '‖' }

/** Any op as inputs → output. Hover an output cell to see which input cells made it. */
export function GenericOp({ trace, scope }: VizProps) {
  const e = trace.get(scope)
  const inputs = e.inputs.map((id) => trace.get(id))
  const glyph = GLYPH[e.op]
  const factor = e.attrs.factor
  return (
    <Eq>
      {inputs.map((inp, n) => (
        <span key={inp.id} className="eq" data-step="inputs">
          {n > 0 && <Sym>{glyph ?? ','}</Sym>}
          <TensorGrid
            label={inp.id.split('.').slice(-2).join('.')}
            traceId={inp.id}
            data={inp.data}
            shape={inp.shape}
            {...axisLabels(trace, inp)}
            cellSize={cellSizeFor(inp.shape, 22)}
          />
        </span>
      ))}
      <Sym note={typeof factor === 'number' ? `× ${factor.toFixed(4)}` : e.op}>→</Sym>
      <div data-step="output">
        <TensorGrid label="Output" traceId={e.id} data={e.data} shape={e.shape} {...axisLabels(trace, e)} cellSize={cellSizeFor(e.shape, 22)} />
      </div>
    </Eq>
  )
}
