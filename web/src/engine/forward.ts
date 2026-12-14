/**
 * The traced forward pass. Mirrors training/model.py op for op; every
 * intermediate is recorded under the scope names in docs/PLAN.md.
 */
import * as ops from './ops'
import { Tracer, type Trace, type TensorId } from './trace'
import type { ModelWeights } from './weights'

export interface ForwardOptions {
  /** Parts to switch off; see knockoutUnits(). Their output is replaced by zeros. */
  knockouts?: readonly string[]
}

/**
 * The parts a learner can switch off: each attention head, each sublayer's
 * branch (attention or MLP), and each sublayer's skip connection.
 */
export function knockoutUnits(nLayer: number, nHead: number): string[] {
  const units: string[] = []
  for (let b = 0; b < nLayer; b++) {
    for (let h = 0; h < nHead; h++) units.push(`block.${b}.attn.head.${h}`)
    for (const s of ['attn', 'mlp']) units.push(`block.${b}.${s}`, `block.${b}.${s}.skip`)
  }
  return units
}

/** The points on the residual stream where the logit lens reads a prediction. */
export function streamPoints(nLayer: number): { point: string; stream: TensorId }[] {
  const points = [{ point: 'embed', stream: 'embed.out' }]
  for (let b = 0; b < nLayer; b++) {
    for (const s of ['attn', 'mlp']) points.push({ point: `block.${b}.${s}`, stream: `block.${b}.${s}.residual` })
  }
  return points
}

export function forward(weights: ModelWeights, ids: readonly number[], options: ForwardOptions = {}): Trace {
  const { config: cfg, vocab } = weights
  if (ids.length === 0 || ids.length > cfg.block_size) {
    throw new Error(`need 1..${cfg.block_size} tokens, got ${ids.length}`)
  }
  const knockouts = new Set(options.knockouts ?? [])
  const known = new Set(knockoutUnits(cfg.n_layer, cfg.n_head))
  for (const k of knockouts) if (!known.has(k)) throw new Error(`unknown knockout ${k}`)
  const tr = new Tracer()
  for (const [name, t] of weights.params) tr.record(name, 'param', [], t)
  const t = (id: TensorId) => tr.tensor(id)

  const layerNorm = (x: TensorId, scope: string) =>
    tr.record(scope, 'layernorm', [x, `${scope}.weight`, `${scope}.bias`],
      ops.layerNorm(t(x), t(`${scope}.weight`), t(`${scope}.bias`), cfg.ln_eps), { eps: cfg.ln_eps })

  const linear = (x: TensorId, scope: string) => {
    const m = tr.record(`${scope}.matmul`, 'matmul', [x, `${scope}.weight`], ops.matmul(t(x), t(`${scope}.weight`)))
    return tr.record(scope, 'add', [m, `${scope}.bias`], ops.add(t(m), t(`${scope}.bias`)))
  }

  /** A knocked-out unit's tensor is replaced by zeros, recorded as `<unit>.off`. */
  const off = (unit: string, id: TensorId) =>
    knockouts.has(unit) ? tr.record(`${unit}.off`, 'ablate', [id], ops.zerosLike(t(id))) : id

  const residual = (x: TensorId, f: TensorId, scope: string) => {
    const [skip, branch] = [off(`${scope}.skip`, x), off(scope, f)]
    const out = tr.record(`${scope}.residual`, 'add', [skip, branch], ops.add(t(skip), t(branch)))
    tr.record(`${scope}.edit_size`, 'rownorm', [branch], ops.rowNorm(t(branch)))
    tr.record(`${scope}.stream_size`, 'rownorm', [out], ops.rowNorm(t(out)))
    return out
  }

  const attention = (x: TensorId, scope: string) => {
    const h = layerNorm(x, `${scope}.norm`)
    const qkv = { q: linear(h, `${scope}.q`), k: linear(h, `${scope}.k`), v: linear(h, `${scope}.v`) }
    const factor = Math.fround(cfg.d_head ** -0.5)
    const heads: TensorId[] = []
    for (let i = 0; i < cfg.n_head; i++) {
      const s = `${scope}.head.${i}`
      const [start, end] = [i * cfg.d_head, (i + 1) * cfg.d_head]
      const [q, k, v] = (['q', 'k', 'v'] as const).map((name) =>
        tr.record(`${s}.${name}`, 'split', [qkv[name]], ops.sliceCols(t(qkv[name]), start, end), { head: i, size: cfg.d_head }))
      const scores = tr.record(`${s}.scores`, 'matmul', [q, k], ops.matmul(t(q), t(k), true), { transposeB: true })
      const scaled = tr.record(`${s}.scaled`, 'scale', [scores], ops.scale(t(scores), factor), { factor })
      const masked = tr.record(`${s}.masked`, 'mask', [scaled], ops.causalMask(t(scaled)), { causal: true })
      const w = tr.record(`${s}.weights`, 'softmax', [masked], ops.softmax(t(masked)))
      heads.push(off(s, tr.record(`${s}.out`, 'matmul', [w, v], ops.matmul(t(w), t(v)))))
    }
    const cat = tr.record(`${scope}.concat`, 'concat', heads, ops.concatCols(heads.map(t)))
    return residual(x, linear(cat, `${scope}.proj`), scope)
  }

  const mlp = (x: TensorId, scope: string) => {
    const up = linear(layerNorm(x, `${scope}.norm`), `${scope}.up`)
    const g = tr.record(`${scope}.gelu`, 'gelu', [up], ops.gelu(t(up)))
    return residual(x, linear(g, `${scope}.down`), scope)
  }

  const positions = ids.map((_, i) => i)
  const tok = tr.record('embed.tok', 'embedding', ['embed.tok.weight'], ops.embedding(t('embed.tok.weight'), ids), { ids: [...ids] })
  const pos = tr.record('embed.pos', 'embedding', ['embed.pos.weight'], ops.embedding(t('embed.pos.weight'), positions), { ids: positions })
  let x = tr.record('embed.out', 'add', [tok, pos], ops.add(t(tok), t(pos)))
  tr.record('embed.stream_size', 'rownorm', [x], ops.rowNorm(t(x)))
  for (let b = 0; b < cfg.n_layer; b++) {
    x = mlp(attention(x, `block.${b}.attn`), `block.${b}.mlp`)
  }
  const logits = linear(layerNorm(x, 'final.norm'), 'unembed')
  tr.record('probs', 'softmax', [logits], ops.softmax(t(logits)))

  // Logit lens: what the model would predict if the stream stopped at each point.
  for (const { point, stream } of streamPoints(cfg.n_layer)) {
    const s = `lens.${point}`
    const n = tr.record(`${s}.norm`, 'layernorm', [stream, 'final.norm.weight', 'final.norm.bias'],
      ops.layerNorm(t(stream), t('final.norm.weight'), t('final.norm.bias'), cfg.ln_eps), { eps: cfg.ln_eps })
    const m = tr.record(`${s}.logits.matmul`, 'matmul', [n, 'unembed.weight'], ops.matmul(t(n), t('unembed.weight')))
    const l = tr.record(`${s}.logits`, 'add', [m, 'unembed.bias'], ops.add(t(m), t('unembed.bias')))
    tr.record(`${s}.probs`, 'softmax', [l], ops.softmax(t(l)))
  }

  return tr.finish(ids.map((id) => vocab[id]), [...ids], vocab)
}
