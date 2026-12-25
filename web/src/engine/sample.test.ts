import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { encode, forward, parseWeights, sampleNext, seededRandom, writeSentence, type WeightsFile } from './index'

const modelDir = fileURLToPath(new URL('../../public/model/', import.meta.url))
const weights = parseWeights(JSON.parse(readFileSync(`${modelDir}weights.json`, 'utf8')) as WeightsFile)
const trace = forward(weights, encode('the cat chased the', weights.vocab))
const v = weights.vocab.length
const traced = trace.get('probs').data.subarray(trace.get('probs').data.length - v)
const sum = (p: Float32Array) => p.reduce((a, b) => a + b, 0)

describe('sampleNext', () => {
  it('at temperature 1 with no top-k gives the traced probabilities', () => {
    const s = sampleNext(trace, { temperature: 1, topK: 0 }, 0.5)
    s.probs.forEach((p, i) => expect(p).toBeCloseTo(traced[i], 6))
  })

  it('ranks tokens from most to least likely', () => {
    const { ranked } = sampleNext(trace, { temperature: 1, topK: 0 }, 0)
    expect(weights.vocab[ranked[0].id]).toBe('mouse')
    for (let i = 1; i < ranked.length; i++) expect(ranked[i - 1].prob).toBeGreaterThanOrEqual(ranked[i].prob)
  })

  it('is greedy at temperature 0 whatever the draw', () => {
    for (const u of [0, 0.5, 0.999]) {
      const s = sampleNext(trace, { temperature: 0, topK: 0 }, u)
      expect(weights.vocab[s.chosen]).toBe('mouse')
      expect(s.probs[s.chosen]).toBe(1)
    }
  })

  it('keeps only k tokens and renormalizes them', () => {
    const s = sampleNext(trace, { temperature: 1, topK: 3 }, 0.99)
    expect(s.ranked.filter((r) => r.kept)).toHaveLength(3)
    expect(sum(s.probs)).toBeCloseTo(1, 5)
    expect(s.ranked.slice(0, 3).map((r) => r.id)).toContain(s.chosen)
  })

  it('sharpens at low temperature and flattens at high temperature', () => {
    const top = (t: number) => sampleNext(trace, { temperature: t, topK: 0 }, 0).ranked[0].prob
    expect(top(0.5)).toBeGreaterThan(top(1))
    expect(top(2)).toBeLessThan(top(1))
  })

  it('picks where the running total first passes the draw', () => {
    const s = sampleNext(trace, { temperature: 1, topK: 0 }, 0)
    expect(s.chosen).toBe(s.ranked[0].id)
    const p0 = s.ranked[0].prob
    expect(sampleNext(trace, { temperature: 1, topK: 0 }, p0 + 1e-4).chosen).toBe(s.ranked[1].id)
  })
})

describe('seededRandom', () => {
  it('repeats for a seed and stays in [0, 1)', () => {
    const [a, b] = [seededRandom(7), seededRandom(7)]
    for (let i = 0; i < 100; i++) {
      const x = a()
      expect(x).toBe(b())
      expect(x).toBeGreaterThanOrEqual(0)
      expect(x).toBeLessThan(1)
    }
  })
})

describe('writeSentence', () => {
  it('writes known words, stops at a full stop or the limit, and repeats itself for the same seed', () => {
    for (let seed = 0; seed < 25; seed++) {
      const words = writeSentence(weights, 'the', 7, seed).split(' ')
      expect(words[0]).toBe('the')
      expect(words.length).toBeLessThanOrEqual(7)
      expect(words.slice(0, -1)).not.toContain('.')
      if (words.length < 7) expect(words.at(-1)).toBe('.')
      for (const w of words) expect(weights.vocab).toContain(w)
      expect(writeSentence(weights, 'the', 7, seed)).toBe(words.join(' '))
    }
  })
})
