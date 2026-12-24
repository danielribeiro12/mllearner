import { describe, expect, it } from 'vitest'
import { fixtureTrace } from '../fixtures/fixtureTrace'
import { blend, dotProduct } from './explain'

const trace = fixtureTrace('the big dog chased the small')

describe('dotProduct', () => {
  it.each([...trace.events.values()].filter((e) => e.op === 'matmul').map((e) => [e.id] as const))('%s: terms sum to the traced cell', (id) => {
    const e = trace.get(id)
    const [m, n] = e.shape
    for (const [i, j] of [[0, 0], [m - 1, n - 1], [Math.floor(m / 2), Math.floor(n / 2)]]) {
      const d = dotProduct(trace, id, i, j)
      expect(d.sum).toBeCloseTo(e.data[i * n + j], 4)
      expect(d.terms).toHaveLength(trace.get(e.inputs[0]).shape[1])
      expect(d.terms.at(-1)!.total).toBe(d.sum)
    }
  })

  it('rejects non-matmul events', () => {
    expect(() => dotProduct(trace, 'embed.out', 0, 0)).toThrow(/not a matmul/)
  })
})

describe('blend', () => {
  it.each([0, 3, 6])('parts add up to what the head gives word %i', (reader) => {
    for (const head of ['block.0.attn.head.0', 'block.1.attn.head.1']) {
      const out = trace.get(`${head}.out`)
      const d = out.shape[1]
      const parts = blend(trace, head, reader)
      for (let c = 0; c < d; c++) {
        expect(parts.reduce((s, p) => s + p.part[c], 0)).toBeCloseTo(out.data[reader * d + c], 4)
      }
      expect(parts.reduce((s, p) => s + p.share, 0)).toBeCloseTo(1, 5)
    }
  })
})
