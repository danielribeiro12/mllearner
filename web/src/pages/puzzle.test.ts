import { expect, it } from 'vitest'
import { WORD_GROUPS } from '../app/wordGroups'
import { encode, forward } from '../engine'
import { fixtureWeights } from '../fixtures/fixtureTrace'
import { chanceOf, topGuesses } from '../components/guesses'
import { STORY } from '../journey/run'
import { PARTS } from './puzzle'

// The last puzzle's wording relies on these facts about the trained model. If retraining breaks one,
// pick another sentence or reword the step.
const run = (knockouts: string[] = []) => forward(fixtureWeights, encode(STORY, fixtureWeights.vocab), { knockouts })

it('starts with the model favouring cheese', () => {
  const [first, second] = topGuesses(run())
  expect(first.word).toBe('cheese')
  expect(first.p).toBeGreaterThan(3 * second.p)
})

it('has exactly one part that changes the answer: block 1 attention', () => {
  const breaking = PARTS.filter((p) => topGuesses(run([p.unit]))[0].word !== 'cheese')
  expect(breaking.map((p) => p.unit)).toEqual(['block.0.attn'])
})

it('makes the model guess animals and people instead of food once that part is off', () => {
  const off = run(['block.0.attn'])
  const living = WORD_GROUPS.find((g) => g.label === 'Animals and people')!.words
  for (const g of topGuesses(off)) expect(living).toContain(g.word)
  expect(chanceOf(off, 'cheese')).toBeLessThan(0.05)
})

it('has the last word reading mostly from “mouse” and “ate” in block 1', () => {
  const t = run()
  const n = t.tokens.length
  for (const h of [0, 1]) {
    const row = t.get(`block.0.attn.head.${h}.weights`).data.slice((n - 1) * n)
    expect(row[t.tokens.indexOf('mouse')] + row[t.tokens.indexOf('ate')]).toBeGreaterThan(0.9)
  }
})
