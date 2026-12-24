import { describe, expect, it } from 'vitest'
import { fixtureWeights as W } from '../fixtures/fixtureTrace'
import { nearestWords, neuronResponses } from './explore'
import { forward } from './forward'
import { encode } from './tokenizer'

const id = (w: string) => W.vocab.indexOf(w)

describe('nearestWords', () => {
  it('finds words used the same way', () => {
    const top = (w: string) => W.vocab[nearestWords(W, id(w), 1)[0].id]
    expect(top('the')).toBe('a')
    expect(['stood', 'waited']).toContain(top('sat'))
    expect(top('cheese')).toBe('fish')
  })

  it('is sorted, within −1 and 1, symmetric, and leaves out the word itself and special tokens', () => {
    const all = nearestWords(W, id('cat'), 100)
    expect(all).toHaveLength(W.vocab.length - 3)
    for (let i = 1; i < all.length; i++) expect(all[i].score).toBeLessThanOrEqual(all[i - 1].score)
    expect(all[0].score).toBeLessThanOrEqual(1)
    expect(all.at(-1)!.score).toBeGreaterThanOrEqual(-1)
    const back = nearestWords(W, all[0].id, 100).find((w) => w.id === id('cat'))!
    expect(back.score).toBeCloseTo(all[0].score, 5)
  })
})

describe('neuronResponses', () => {
  const ids = encode('the mouse ate the', W.vocab)

  it('matches a plain forward pass for the word that is really there', () => {
    const real = forward(W, ids).get('block.0.mlp.gelu').data.slice(3 * 64, 4 * 64)
    expect([...neuronResponses(W, ids, 3, 0).get(id('ate'))!]).toEqual([...real])
  })

  it('runs every word the model knows', () => {
    expect(neuronResponses(W, ids, 2, 1).size).toBe(W.vocab.length - 2)
  })
})
