import { useRef } from 'react'
import type { Kind } from '../../components/colors'
import { maxAbsFinite } from '../../components/colors'
import { TensorGrid } from '../../components/TensorGrid'
import type { Trace } from '../../engine'
import { blockOf, paths } from '../routes'
import { Section } from '../shared/Eq'
import { FlowArrow } from '../shared/FlowArrow'
import { OpLink } from '../shared/OpLink'
import type { VizProps } from '../types'
import { ZoomBox } from '../zoom/ZoomBox'
import { SkipArc } from './SkipArc'
import './block.css'

interface Sublayer {
  n: number
  step: string
  title: string
  intro: string
  input: string
  norm: string
  normTo: string
  f: string
  fTitle: string
  fSub: string
  fKind: Kind
  fTo: string
  out: string
}

const CELL = 11

function SublayerRow({ trace, s }: { trace: Trace; s: Sublayer }) {
  const row = useRef<HTMLDivElement>(null)
  const start = useRef<HTMLDivElement>(null)
  const plus = useRef<HTMLSpanElement>(null)
  const x = trace.get(s.input)
  const out = trace.get(s.out)
  const n = trace.tokens.length
  // The stream before and after share a scale so the change is visible.
  const streamMax = Math.max(maxAbsFinite(x.data), maxAbsFinite(out.data))
  const grid = (id: string, label: string, maxAbs?: number, tokens = false) => {
    const e = trace.get(id)
    return <TensorGrid label={label} traceId={e.id} data={e.data} shape={e.shape} cellSize={CELL} maxAbs={maxAbs} rowTokens={tokens ? trace.tokens : undefined} />
  }
  return (
    <Section n={s.n} step={s.step} title={s.title} intro={s.intro}>
      <div className="sublayer" ref={row}>
        {/* Data flow order: stream in → LayerNorm → normalized → f → update → ⊕ (with the skip copy) → stream out */}
        <SkipArc container={row} from={start} to={plus} n={n} flow={s.step} order={1} />
        <div ref={start} data-flow={s.step} data-order={0}>
          {grid(s.input, 'Stream in', streamMax, true)}
        </div>
        <FlowArrow n={n} flow={s.step} order={1} />
        <span className="flow-flash" data-flow={s.step} data-order={2} data-flash>
          <ZoomBox kind="norm" title="LayerNorm" subtitle="normalize each row" to={s.normTo} />
        </span>
        <FlowArrow n={n} flow={s.step} order={2} />
        <div data-flow={s.step} data-order={3}>
          {grid(s.norm, 'Normalized')}
        </div>
        <FlowArrow n={n} flow={s.step} order={3} />
        <span className="flow-flash" data-flow={s.step} data-order={4} data-flash>
          <ZoomBox kind={s.fKind} title={s.fTitle} subtitle={s.fSub} to={s.fTo} />
        </span>
        <FlowArrow n={n} flow={s.step} order={4} />
        <div data-flow={s.step} data-order={5}>
          {grid(s.f, 'Update')}
        </div>
        <span ref={plus} className="sublayer-plus flow-flash" data-flow={s.step} data-order={6} data-flash>
          <OpLink event={`${s.step}.residual`} note="add to stream">⊕</OpLink>
        </span>
        <div data-flow={s.step} data-order={7}>
          {grid(s.out, 'Stream out', streamMax)}
        </div>
      </div>
    </Section>
  )
}

/** One transformer block: two sublayers on the residual stream. */
export function BlockView({ trace, scope }: VizProps) {
  const b = blockOf(scope)
  const input = b === 0 ? 'embed.out' : `block.${b - 1}.mlp.residual`
  const sublayers: Sublayer[] = [
    {
      n: 1, step: 'attn', title: 'Attention sublayer',
      intro: 'A copy of the stream is normalized and passed through attention, where tokens read from earlier tokens. The result is added back onto the stream.',
      input, norm: `${scope}.attn.norm`, normTo: paths.norm(b, 'attn'),
      f: `${scope}.attn.proj`, fTitle: 'Multi-head attention', fSub: '2 heads · tokens talk', fKind: 'attn', fTo: paths.attention(b),
      out: `${scope}.attn.residual`,
    },
    {
      n: 2, step: 'mlp', title: 'Feed-forward sublayer',
      intro: 'Same pattern again: normalize a copy, run it through a small neural network (each token on its own), and add the result back.',
      input: `${scope}.attn.residual`, norm: `${scope}.mlp.norm`, normTo: paths.norm(b, 'mlp'),
      f: `${scope}.mlp.down`, fTitle: 'Feed-forward network', fSub: '16 → 64 → 16 · per token', fKind: 'ffn', fTo: paths.mlp(b),
      out: `${scope}.mlp.residual`,
    },
  ]
  return (
    <>
      {sublayers.map((s) => (
        <SublayerRow key={s.step} trace={trace} s={s} />
      ))}
    </>
  )
}
