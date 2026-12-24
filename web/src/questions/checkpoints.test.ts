import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { encode, forward, parseWeights, type WeightsFile } from '../engine'
import { CHECKPOINTS } from './checkpoints'

const modelDir = fileURLToPath(new URL('../../public/model/', import.meta.url))
const weights = parseWeights(JSON.parse(readFileSync(`${modelDir}weights.json`, 'utf8')) as WeightsFile)
const sentences = ['the cat sat on the', 'the mouse ate the', 'a dog saw the cat .', 'the', 'zebra']

describe.each(CHECKPOINTS.map((c) => [c.id, c] as const))('%s', (_, c) => {
  it.each(sentences)('has an answer among its options for “%s”', (text) => {
    const ctx = { trace: forward(weights, encode(text, weights.vocab)), weights }
    const options = c.options(ctx)
    expect(options.length).toBeGreaterThanOrEqual(2)
    expect(options.map((o) => o.id)).toContain(c.answer(ctx))
    expect(c.question(ctx)).toMatch(/\?$/)
    expect(c.explain(ctx).length).toBeGreaterThan(20)
  })
})

it('has the answers the wording expects', () => {
  const ctx = { trace: forward(weights, encode('the mouse ate the', weights.vocab)), weights }
  const answer = (id: string) => CHECKPOINTS.find((x) => x.id === id)!.answer(ctx)
  expect(answer('nearest-word')).toBe('stood')
  expect(answer('greedy')).toBe('same')
})
