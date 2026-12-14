import { describe, expect, it } from 'vitest'
import * as ops from './ops'
import { tensor } from './tensor'
import { Tracer } from './trace'

const values = (t: { data: Float32Array }) => Array.from(t.data)

describe('ops', () => {
  const a = tensor([2, 3], [1, 2, 3, 4, 5, 6])

  it('matmul multiplies rows by columns', () => {
    const b = tensor([3, 2], [1, 0, 0, 1, 1, 1])
    expect(ops.matmul(a, b)).toEqual(tensor([2, 2], [4, 5, 10, 11]))
  })

  it('matmul with transposeB computes a @ bᵀ', () => {
    expect(ops.matmul(a, a, true)).toEqual(tensor([2, 2], [14, 32, 32, 77]))
  })

  it('matmul rejects mismatched shapes', () => {
    expect(() => ops.matmul(a, a)).toThrow(/shape mismatch/)
  })

  it('add broadcasts a 1-D bias over rows', () => {
    expect(values(ops.add(a, tensor([3], [10, 20, 30])))).toEqual([11, 22, 33, 14, 25, 36])
  })

  it('causalMask hides the future and softmax gives it zero weight', () => {
    const masked = ops.causalMask(tensor([2, 2], [1, 2, 3, 4]))
    expect(values(masked)).toEqual([1, -Infinity, 3, 4])
    const p = values(ops.softmax(masked))
    expect(p[0]).toBe(1)
    expect(p[1]).toBe(0)
    expect(p[2] + p[3]).toBeCloseTo(1, 6)
  })

  it('layerNorm gives each row zero mean and unit variance before the affine step', () => {
    const y = values(ops.layerNorm(a, tensor([3], [1, 1, 1]), tensor([3], [0, 0, 0]), 0))
    expect(y[0] + y[1] + y[2]).toBeCloseTo(0, 6)
    expect(y[3] ** 2 + y[4] ** 2 + y[5] ** 2).toBeCloseTo(3, 5)
  })

  it('gelu is ~0 for large negatives and ~x for large positives', () => {
    expect(values(ops.gelu(tensor([3], [-10, 0, 10])))).toEqual([-0, 0, 10])
  })

  it('embedding looks up rows and rejects bad ids', () => {
    expect(values(ops.embedding(a, [1, 0]))).toEqual([4, 5, 6, 1, 2, 3])
    expect(() => ops.embedding(a, [2])).toThrow(/out of range/)
  })

  it('sliceCols and concatCols are inverses', () => {
    const parts = [ops.sliceCols(a, 0, 1), ops.sliceCols(a, 1, 3)]
    expect(values(parts[1])).toEqual([2, 3, 5, 6])
    expect(ops.concatCols(parts)).toEqual(a)
  })
})

describe('Tracer', () => {
  it('rejects duplicate ids and unknown inputs', () => {
    const tr = new Tracer()
    tr.record('x', 'param', [], tensor([1]))
    expect(() => tr.record('x', 'param', [], tensor([1]))).toThrow(/duplicate/)
    expect(() => tr.record('y', 'add', ['nope'], tensor([1]))).toThrow(/unknown input/)
  })

  it('byScope matches whole scope segments only', () => {
    const tr = new Tracer()
    for (const id of ['block.1', 'block.1.attn.q', 'block.10.attn.q']) tr.record(id, 'param', [], tensor([1]))
    expect(tr.finish([], []).byScope('block.1').map((e) => e.id)).toEqual(['block.1', 'block.1.attn.q'])
  })
})
