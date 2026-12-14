/**
 * Provenance must describe how each value was really computed: rebuilding an
 * output cell from only its source cells has to give the traced value.
 */
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { dotProduct } from './explain'
import { encode, forward, parseWeights, type WeightsFile } from './index'
import { displayProvenance, provenance } from './provenance'

const modelDir = fileURLToPath(new URL('../../public/model/', import.meta.url))
const weights = parseWeights(JSON.parse(readFileSync(`${modelDir}weights.json`, 'utf8')) as WeightsFile)
// Knock out one head and one skip so 'ablate' events are covered too.
const trace = forward(weights, encode('the big dog chased the small', weights.vocab), {
  knockouts: ['block.0.attn.head.1', 'block.1.mlp.skip'],
})
const computed = [...trace.events.values()].filter((e) => e.op !== 'param')

/** A few cells per event: first, last and two in between. */
const sample = (size: number) => [...new Set([0, size - 1, Math.floor(size / 3), Math.floor((2 * size) / 3)])]

describe('provenance', () => {
  it.each(computed.map((e) => [e.id, e] as const))('%s: rebuilds each sampled cell from its sources', (_, e) => {
    for (const index of sample(e.data.length)) {
      const sources = provenance(trace, e.id, index)
      expect(sources.length).toBeGreaterThan(0)
      for (const s of sources) {
        expect(e.inputs).toContain(s.id)
        for (const i of s.indices) expect(i).toBeLessThan(trace.get(s.id).data.length)
      }
      const v = (k: number) => sources[k].indices.map((i) => trace.get(sources[k].id).data[i])
      const out = e.data[index]
      switch (e.op) {
        case 'matmul': {
          const [a, b] = [v(0), v(1)]
          expect(a.reduce((acc, x, p) => acc + x * b[p], 0)).toBeCloseTo(out, 4)
          break
        }
        case 'add':
          expect(v(0)[0] + v(1)[0]).toBeCloseTo(out, 5)
          break
        case 'scale':
          expect(v(0)[0] * (e.attrs.factor as number)).toBeCloseTo(out, 5)
          break
        case 'embedding':
        case 'split':
        case 'concat':
          expect(v(0)[0]).toBe(out)
          break
        case 'mask':
          expect(out === -Infinity || out === v(0)[0]).toBe(true)
          break
        case 'ablate':
          expect(out).toBe(0)
          break
        case 'rownorm':
          expect(Math.sqrt(v(0).reduce((acc, x) => acc + x * x, 0))).toBeCloseTo(out, 4)
          break
        case 'softmax':
        case 'layernorm':
          expect(sources[0].indices).toHaveLength(e.shape[1])
          break
        case 'gelu':
          expect(Math.sign(out) === Math.sign(v(0)[0]) || Math.abs(out) < 1e-3).toBe(true)
          break
        default:
          throw new Error(`untested op ${e.op}`)
      }
    }
  })

  it('has no sources for parameters', () => {
    expect(provenance(trace, 'block.0.attn.q.weight', 0)).toEqual([])
  })
})

describe('displayProvenance', () => {
  it('looks through a linear layer to its input row and weight column', () => {
    const ids = displayProvenance(trace, 'block.0.attn.q', 3 * 16 + 5).map((s) => s.id)
    expect(ids).toEqual(['block.0.attn.q.matmul', 'block.0.attn.q.bias', 'block.0.attn.norm', 'block.0.attn.q.weight'])
  })

  it('leaves other adds alone', () => {
    expect(displayProvenance(trace, 'embed.out', 0).map((s) => s.id)).toEqual(['embed.tok', 'embed.pos'])
  })
})

describe('dotProduct', () => {
  it.each(computed.filter((e) => e.op === 'matmul').map((e) => [e.id] as const))('%s: terms sum to the traced cell', (id) => {
    const e = trace.get(id)
    const [m, n] = e.shape
    for (const [i, j] of [[0, 0], [m - 1, n - 1], [Math.floor(m / 2), Math.floor(n / 2)]]) {
      const d = dotProduct(trace, id, i, j)
      expect(d.sum).toBeCloseTo(e.data[i * n + j], 4)
      expect(d.terms).toHaveLength(trace.get(e.inputs[0]).shape[1])
    }
  })

  it('rejects non-matmul events', () => {
    expect(() => dotProduct(trace, 'embed.out', 0, 0)).toThrow(/not a matmul/)
  })
})
