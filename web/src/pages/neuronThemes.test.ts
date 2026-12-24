import { expect, it } from 'vitest'
import { encode, neuronResponses } from '../engine'
import { fixtureWeights as W } from '../fixtures/fixtureTrace'
import { favouritesOf, themeOf } from './neuronThemes'

it('has neurons for the themes the page names: actions, places and describing words', () => {
  const ids = encode('the mouse ate the', W.vocab)
  const themes = new Set<string>()
  for (const position of [2, 3, 4]) {
    for (const block of [0, 1]) {
      const responses = neuronResponses(W, ids, position, block)
      for (let n = 0; n < W.config.d_mlp; n++) {
        const favourites = favouritesOf(responses, n, W.vocab)
        // A neuron that hardly fires for anything doesn't count.
        if (favourites[0].fires > 0.5) themes.add(themeOf(favourites) ?? 'none')
      }
    }
  }
  for (const t of ['Actions', 'Places', 'Describing words']) expect([...themes]).toContain(t)
})
