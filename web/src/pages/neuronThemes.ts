/** What a neuron reacts to, in words: its favourite words and, if they agree, their theme. */
import { WORD_GROUPS } from '../app/wordGroups'

const SHOWN = 6

export interface Favourite {
  word: string
  fires: number
}

/** The words one neuron fires hardest for. */
export function favouritesOf(responses: Map<number, Float32Array>, neuron: number, vocab: readonly string[]): Favourite[] {
  return [...responses]
    .map(([id, out]) => ({ word: vocab[id], fires: out[neuron] }))
    .sort((a, b) => b.fires - a.fires)
    .slice(0, SHOWN)
}

/** The kind of word a neuron goes for, when all but one of its favourites agree. */
export function themeOf(favourites: readonly Favourite[]): string | undefined {
  return WORD_GROUPS.find((g) => favourites.filter((f) => g.words.includes(f.word)).length >= SHOWN - 1)?.label
}
