import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { expect, it } from 'vitest'
import { encode, forward, parseWeights, type WeightsFile } from '../../engine'
import { journey } from './journey'

const modelDir = fileURLToPath(new URL('../../../public/model/', import.meta.url))
const weights = parseWeights(JSON.parse(readFileSync(`${modelDir}weights.json`, 'utf8')) as WeightsFile)
const trace = forward(weights, encode('the mouse ate the', weights.vocab))

it('walks the stream from the embeddings to the last block', () => {
  const stops = journey(trace, 4)
  expect(stops.map((s) => s.title)).toEqual([
    'Embeddings',
    'Block 1 attention',
    'Block 1 feed-forward',
    'Block 2 attention',
    'Block 2 feed-forward',
  ])
  expect(stops[0].edit).toBeNull()
  // The last stop's lens is the model's real prediction.
  const v = weights.vocab.length
  expect([...stops.at(-1)!.lens]).toEqual([...trace.get('probs').data.slice(4 * v, 5 * v)])
})
