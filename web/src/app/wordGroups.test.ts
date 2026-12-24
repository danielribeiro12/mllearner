import { expect, it } from 'vitest'
import { BOS, UNK } from '../engine'
import { fixtureWeights } from '../fixtures/fixtureTrace'
import { WORD_GROUPS } from './wordGroups'

it('offers every word the model knows exactly once', () => {
  const offered = WORD_GROUPS.flatMap((g) => g.words).sort()
  expect(offered).toEqual(fixtureWeights.vocab.filter((w) => w !== BOS && w !== UNK).sort())
})
