import { Tex } from '../../components/Tex'
import { Section } from '../shared/Eq'
import type { VizProps } from '../types'
import { GenericOp } from './GenericOp'
import { MatmulOp } from './MatmulOp'
import { OP_INFO, opTitle } from './opInfo'
import './op.css'

/** Level 4: one traced operation, with its formula and cell-level provenance. */
export function OpView({ trace, scope }: VizProps) {
  const e = trace.get(scope)
  const info = OP_INFO[e.op]
  return (
    <Section
      title={`${opTitle(e)} · ${e.id}`}
      intro={
        <>
          {info?.what} <span className="hint">Hover any output cell: the cells it was computed from light up in yellow.</span>
        </>
      }
    >
      {info?.tex && <Tex block>{info.tex}</Tex>}
      {e.op === 'matmul' ? <MatmulOp trace={trace} scope={scope} /> : <GenericOp trace={trace} scope={scope} />}
    </Section>
  )
}
