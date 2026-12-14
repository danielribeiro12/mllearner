import { useRef } from 'react'
import type { Kind } from '../../components/colors'
import { maxAbsFinite } from '../../components/colors'
import { TensorGrid } from '../../components/TensorGrid'
import type { Trace } from '../../engine'
import { blockOf, paths } from '../routes'
import { Section, Sym } from '../shared/Eq'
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
  // The stream before and after share a scale so the change is visible.
  const streamMax = Math.max(maxAbsFinite(x.data), maxAbsFinite(out.data))
  const grid = (id: string, label: string, maxAbs?: number, tokens = false) => {
    const e = trace.get(id)
    return <TensorGrid label={label} traceId={e.id} data={e.data} shape={e.shape} cellSize={CELL} maxAbs={maxAbs} rowTokens={tokens ? trace.tokens : undefined} />
  }
  return (
    <Section n={s.n} step={s.step} title={s.title} intro={s.intro}>
      <div className="sublayer" ref={row}>
        <SkipArc container={row} from={start} to={plus} />
        <div ref={start}>{grid(s.input, 'Stream in', streamMax, true)}</div>
        <Sym>→</Sym>
        <ZoomBox kind="norm" title="LayerNorm" subtitle="normalize each row" to={s.normTo} />
        <Sym>→</Sym>
        {grid(s.norm, 'Normalized')}
        <Sym>→</Sym>
        <ZoomBox kind={s.fKind} title={s.fTitle} subtitle={s.fSub} to={s.fTo} />
        <Sym>→</Sym>
        {grid(s.f, 'Update')}
        <span ref={plus} className="sublayer-plus">
          <OpLink event={`${s.step}.residual`} note="add to stream">⊕</OpLink>
        </span>
        {grid(s.out, 'Stream out', streamMax)}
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
