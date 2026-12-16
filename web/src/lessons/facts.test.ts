import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { encode, forward, parseWeights, type WeightsFile } from '../engine'
import { FACTS } from './facts'

const modelDir = fileURLToPath(new URL('../../public/model/', import.meta.url))
const weights = parseWeights(JSON.parse(readFileSync(`${modelDir}weights.json`, 'utf8')) as WeightsFile)
const sentences = ['the cat sat on the', 'the mouse ate the', 'the', 'zebra']
// Scopes of every view a lesson sits above.
const scopes = ['', 'embed', 'block.0', 'block.1', 'block.1.attn', 'block.1.mlp', 'block.1.mlp.norm', 'final.norm']

describe.each(Object.entries(FACTS))('%s', (_, fact) => {
  it.each(sentences)('reads cleanly for “%s” in every view', (text) => {
    const trace = forward(weights, encode(text, weights.vocab))
    for (const scope of scopes) {
      const s = fact(trace, scope)
      expect(s.length).toBeGreaterThan(30)
      expect(s).not.toMatch(/undefined|NaN/)
    }
  })
})

it('quotes the block of the view it sits above', () => {
  const trace = forward(weights, encode('the cat sat on the', weights.vocab))
  expect(FACTS['mlp-units'](trace, 'block.1.mlp')).toContain('block 2')
  expect(FACTS['attn-match'](trace, 'block.0.attn')).toContain('block 1')
})

it('quotes the real attention weight', () => {
  const s = FACTS['attn-match'](forward(weights, encode('the cat sat on the', weights.vocab)), 'block.0.attn')
  expect(s).toContain('“on”')
  expect(s).toContain('93%')
})
