import { describe, expect, it } from 'vitest'
import { topK } from '../components/display'
import { topGuesses } from '../components/guesses'
import { blend, dotProduct, nearestWords, neuronResponses } from '../engine'
import { fixtureWeights } from '../fixtures/fixtureTrace'
import { guessStops } from '../pages/guessStops'
import { favouritesOf, themeOf } from '../pages/neuronThemes'
import { ATE, FIRST_THE, LAST_THE, makeRun, MOUSE, rowAt } from './run'
import { CHAPTERS, stepOf, stepPath, STEPS } from './steps'

// The journey says these things about the trained model. If retraining breaks one, change the sentence or the wording.
const run = makeRun(fixtureWeights)
const { story, other } = run
const HEAD = 'block.0.attn.head.0'
const top = (row: Float32Array) => topK(row, 1)[0]

describe('the path', () => {
  it('has unique addresses that lead back to their step', () => {
    expect(new Set(STEPS.map((s) => s.id)).size).toBe(STEPS.length)
    STEPS.forEach((_, i) => expect(stepOf(stepPath(i))).toBe(i))
  })

  it('knows the journey in general, unknown steps, and other pages', () => {
    expect(stepOf('/journey')).toBe(-1)
    expect(stepOf('/journey/')).toBe(-1)
    expect(stepOf('/journey/nope')).toBe(-1)
    expect(stepOf('/overview')).toBeNull()
  })

  it('goes through the chapters in order and leaves none empty', () => {
    const chapters = STEPS.map((s) => s.chapter)
    expect([...chapters].sort((a, b) => a - b)).toEqual(chapters)
    expect(new Set(chapters).size).toBe(CHAPTERS.length)
  })
})

describe('what the words steps say', () => {
  it('both “the”s have the same numbers, until their place is added', () => {
    expect([...rowAt(story, 'embed.tok', FIRST_THE)]).toEqual([...rowAt(story, 'embed.tok', LAST_THE)])
    expect([...rowAt(story, 'embed.out', FIRST_THE)]).not.toEqual([...rowAt(story, 'embed.out', LAST_THE)])
  })

  it('“stood” is close to “sat”', () => {
    const id = (w: string) => fixtureWeights.vocab.indexOf(w)
    expect(nearestWords(fixtureWeights, id('sat'), 100).find((n) => n.id === id('stood'))!.score).toBeGreaterThan(0.75)
  })
})

describe('what the attention steps say', () => {
  it('the last “the” looks hardest at “ate”, then at “mouse”', () => {
    expect(topK(rowAt(story, `${HEAD}.weights`, LAST_THE), 2)).toEqual([ATE, MOUSE])
  })

  it('in the other sentence, head 1 finds the action and head 2 finds who did it', () => {
    expect(other.tokens[top(rowAt(other, `${HEAD}.weights`, LAST_THE))]).toBe('ate')
    expect(other.tokens[top(rowAt(other, 'block.0.attn.head.1.weights', LAST_THE))]).toBe('cat')
  })

  it('“ate” scores below zero, yet higher than every other word', () => {
    const scores = story.tokens.map((_, k) => dotProduct(story, `${HEAD}.scores`, LAST_THE, k).sum)
    expect(scores[ATE]).toBeLessThan(0)
    expect(scores.indexOf(Math.max(...scores))).toBe(ATE)
  })

  it('without the cover, “ate” would match best with the “the” after it', () => {
    expect(top(rowAt(story, `${HEAD}.scores`, ATE))).toBe(LAST_THE)
  })

  it('the mix is almost all “ate” and “mouse”', () => {
    const parts = blend(story, HEAD, LAST_THE)
    expect(parts[ATE].share + parts[MOUSE].share).toBeGreaterThan(0.9)
  })

  it('one look back changes the guess to cheese', () => {
    const guess = (point: string) => story.vocab[top(rowAt(story, `lens.${point}.probs`, LAST_THE))]
    expect(guess('embed')).not.toBe('cheese')
    expect(guess('block.0.attn')).toBe('cheese')
  })
})

describe('what the neuron steps say', () => {
  it('different words wake different neurons', () => {
    const hardest = [FIRST_THE, MOUSE, ATE, LAST_THE].map((i) => top(rowAt(story, 'block.0.mlp.gelu', i)))
    expect(new Set(hardest).size).toBeGreaterThan(2)
  })

  it('the darkest neuron for “ate” prefers actions', () => {
    const responses = neuronResponses(fixtureWeights, story.ids, ATE, 0)
    expect(themeOf(favouritesOf(responses, top(rowAt(story, 'block.0.mlp.gelu', ATE)), story.vocab))).toBe('Actions')
  })

  it('one compared neuron fires and the other stays quiet', () => {
    const totals = rowAt(story, 'block.0.mlp.up', ATE)
    const out = rowAt(story, 'block.0.mlp.gelu', ATE)
    const [high, low] = [totals.indexOf(Math.max(...totals)), totals.indexOf(Math.min(...totals))]
    expect(out[high]).toBeGreaterThan(1)
    expect(Math.abs(out[low])).toBeLessThan(0.2)
  })
})

describe('what the answer steps say', () => {
  it('the guess wobbles, then settles on cheese', () => {
    const stops = guessStops(story, LAST_THE)
    const cheese = stops.map((s) => s.lens[story.vocab.indexOf('cheese')])
    expect(stops).toHaveLength(5)
    expect(cheese[2]).toBeLessThan(cheese[1])
    expect(top(stops.at(-1)!.lens)).toBe(story.vocab.indexOf('cheese'))
    expect(topGuesses(story, 1)[0].word).toBe('cheese')
  })
})
