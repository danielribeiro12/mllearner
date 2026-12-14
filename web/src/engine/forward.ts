/**
 * The traced forward pass. Mirrors training/model.py op for op; every
 * intermediate is recorded under the scope names in docs/PLAN.md.
 */
import * as ops from './ops'
import { Tracer, type Trace, type TensorId } from './trace'
import type { ModelWeights } from './weights'

export function forward(weights: ModelWeights, ids: readonly number[]): Trace {
  const { config: cfg, vocab } = weights
  if (ids.length === 0 || ids.length > cfg.block_size) {
    throw new Error(`need 1..${cfg.block_size} tokens, got ${ids.length}`)
  }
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

  const residual = (x: TensorId, f: TensorId, scope: string) =>
    tr.record(`${scope}.residual`, 'add', [x, f], ops.add(t(x), t(f)))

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
      heads.push(tr.record(`${s}.out`, 'matmul', [w, v], ops.matmul(t(w), t(v))))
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
  for (let b = 0; b < cfg.n_layer; b++) {
    x = mlp(attention(x, `block.${b}.attn`), `block.${b}.mlp`)
  }
  const logits = linear(layerNorm(x, 'final.norm'), 'unembed')
  tr.record('probs', 'softmax', [logits], ops.softmax(t(logits)))

  return tr.finish(ids.map((id) => vocab[id]), [...ids], vocab)
}
