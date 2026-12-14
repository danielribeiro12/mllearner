/**
 * Golden tests: run the TypeScript engine on the sentences in
 * public/model/golden and compare every recorded tensor with PyTorch's.
 * Regenerate the goldens with training/export_traces.py.
 */
import { readFileSync, readdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { afterAll, describe, expect, it } from 'vitest'
import { encode, forward, parseWeights, type WeightsFile } from './index'

const TOLERANCE = 1e-4

interface GoldenEvent {
  id: string
  op: string
  inputs: string[]
  shape: number[]
  data: (number | null)[]
}
interface GoldenFile {
  text: string
  ids: number[]
  tokens: string[]
  knockouts?: string[]
  events: GoldenEvent[]
}

const modelDir = fileURLToPath(new URL('../../public/model/', import.meta.url))
const readJson = <T,>(path: string): T => JSON.parse(readFileSync(modelDir + path, 'utf8')) as T
const weights = parseWeights(readJson<WeightsFile>('weights.json'))
const files = readdirSync(`${modelDir}golden`).filter((f) => f.endsWith('.json') && f !== 'index.json')

let worst = { diff: 0, where: '' }
afterAll(() => console.log(`golden: worst |engine - torch| = ${worst.diff.toExponential(2)} at ${worst.where}`))

it('has golden files to check', () => {
  expect(files.length).toBeGreaterThan(0)
})

describe.each(files)('%s', (file) => {
  const golden = readJson<GoldenFile>(`golden/${file}`)
  const ids = encode(golden.text, weights.vocab)
  const trace = forward(weights, ids, { knockouts: golden.knockouts ?? [] })

  it('tokenizes like Python', () => {
    expect(ids).toEqual(golden.ids)
    expect(trace.tokens).toEqual(golden.tokens)
  })

  it('records the same events in the same order', () => {
    const computed = [...trace.events.values()].filter((e) => e.op !== 'param').map((e) => e.id)
    expect(computed).toEqual(golden.events.map((e) => e.id))
  })

  it.each(golden.events.map((e) => [e.id, e] as const))('%s matches PyTorch', (_, g) => {
    const e = trace.get(g.id)
    expect({ op: e.op, inputs: e.inputs, shape: e.shape }).toEqual({ op: g.op, inputs: g.inputs, shape: g.shape })
    let maxDiff = 0
    g.data.forEach((expected, i) => {
      const actual = e.data[i]
      if (expected === null) {
        expect(actual, `${g.id}[${i}] should be masked`).toBe(-Infinity)
        return
      }
      maxDiff = Math.max(maxDiff, Math.abs(actual - expected))
    })
    if (maxDiff > worst.diff) worst = { diff: maxDiff, where: `${file} ${g.id}` }
    expect(maxDiff).toBeLessThanOrEqual(TOLERANCE)
  })
})
