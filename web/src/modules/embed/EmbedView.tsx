import { maxAbsFinite } from '../../components/colors'
import { TensorGrid } from '../../components/TensorGrid'
import { Eq, Section, Sym } from '../shared/Eq'
import { OpLink } from '../shared/OpLink'
import type { VizProps } from '../types'

/** Token ids select rows of the token table; positions select rows of the position table; the rows add up. */
export function EmbedView({ trace, scope }: VizProps) {
  const tok = trace.get(`${scope}.tok`)
  const pos = trace.get(`${scope}.pos`)
  const out = trace.get(`${scope}.out`)
  const tokTable = trace.get(`${scope}.tok.weight`)
  const posTable = trace.get(`${scope}.pos.weight`)
  const T = trace.tokens.length
  const usedWords = new Set(trace.ids)
  const usedPositions = new Set(Array.from({ length: T }, (_, i) => i))
  // One color range for the three [T × 16] results, so equal colors mean equal values.
  const maxAbs = Math.max(maxAbsFinite(tok.data), maxAbsFinite(pos.data), maxAbsFinite(out.data))

  return (
    <>
      <Section
        n={1}
        step="tok"
        title="Look up each token’s row"
        intro="The model has a learned table with one row of 16 numbers per vocabulary word. Each token id simply picks its row (outlined). Nothing is multiplied yet: it is a lookup."
      >
        <Eq>
          <TensorGrid label="Token embedding table" traceId={tokTable.id} data={tokTable.data} shape={tokTable.shape} rowLabels={trace.vocab} highlightRows={usedWords} cellSize={9} />
          <OpLink event="tok" note="pick the rows of the input tokens">→</OpLink>
          <TensorGrid label="Token vectors" traceId={tok.id} data={tok.data} shape={tok.shape} rowTokens={trace.tokens} maxAbs={maxAbs} cellSize={14} />
        </Eq>
      </Section>

      <Section
        n={2}
        step="pos"
        title="Look up each position’s row"
        intro="Attention on its own can’t tell word order apart, so a second table gives every position (0, 1, 2, …) its own learned row."
      >
        <Eq>
          <TensorGrid
            label="Position embedding table"
            traceId={posTable.id}
            data={posTable.data}
            shape={posTable.shape}
            rowLabels={Array.from({ length: posTable.shape[0] }, (_, i) => `pos ${i}`)}
            highlightRows={usedPositions}
            cellSize={12}
          />
          <OpLink event="pos" note={`take the first ${T} rows`}>→</OpLink>
          <TensorGrid label="Position vectors" traceId={pos.id} data={pos.data} shape={pos.shape} rowTokens={trace.tokens} maxAbs={maxAbs} cellSize={14} />
        </Eq>
      </Section>

      <Section
        n={3}
        step="out"
        title="Add them"
        intro="Each token’s starting vector is its word row plus its position row. This is the first value of the residual stream that flows up through the transformer blocks."
      >
        <Eq>
          <TensorGrid label="Token vectors" traceId={tok.id} data={tok.data} shape={tok.shape} rowTokens={trace.tokens} maxAbs={maxAbs} cellSize={14} />
          <OpLink event="out">+</OpLink>
          <TensorGrid label="Position vectors" traceId={pos.id} data={pos.data} shape={pos.shape} maxAbs={maxAbs} cellSize={14} />
          <Sym>=</Sym>
          <TensorGrid label="Residual stream (start)" traceId={out.id} data={out.data} shape={out.shape} maxAbs={maxAbs} cellSize={14} />
        </Eq>
      </Section>
    </>
  )
}
