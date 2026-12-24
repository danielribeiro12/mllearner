import { describe, expect, it } from 'vitest'
import { fixtureTrace } from '../fixtures/fixtureTrace'
import { dotProduct } from './explain'

const trace = fixtureTrace('the big dog chased the small')

describe('dotProduct', () => {
  it.each([...trace.events.values()].filter((e) => e.op === 'matmul').map((e) => [e.id] as const))('%s: terms sum to the traced cell', (id) => {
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
