/**
 * A real trace for stories and component development: the exported weights run
 * through the engine. Import only from stories and tests; the app fetches
 * weights at runtime instead of bundling them.
 */
import weightsJson from '../../public/model/weights.json'
import { encode, forward, parseWeights, type Trace, type WeightsFile } from '../engine'

export const fixtureWeights = parseWeights(weightsJson as unknown as WeightsFile)

export function fixtureTrace(text = 'the big dog chased the small'): Trace {
  return forward(fixtureWeights, encode(text, fixtureWeights.vocab))
}
