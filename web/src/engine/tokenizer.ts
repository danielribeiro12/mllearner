/** Word-level tokenizer. Must match training/common.py (golden tests check the ids). */
export const BOS = '<bos>'
export const UNK = '<unk>'

export function splitWords(text: string): string[] {
  return text.toLowerCase().replaceAll('.', ' . ').split(/\s+/).filter(Boolean)
}

/** Text to token ids, always starting with <bos>. Unknown words become <unk>. */
export function encode(text: string, vocab: readonly string[]): number[] {
  const index = new Map(vocab.map((w, i) => [w, i]))
  const lookup = (w: string) => index.get(w) ?? index.get(UNK)!
  return [lookup(BOS), ...splitWords(text).map(lookup)]
}

export interface Tokenized {
  ids: number[]
  /** Typed words that aren't in the vocabulary (each became <unk>). */
  unknown: string[]
  /** Words dropped because the context only holds maxTokens tokens (including <bos>). */
  dropped: number
}

/** encode() for text a learner typed: reports unknown words and trims to the context length. */
export function tokenize(text: string, vocab: readonly string[], maxTokens: number): Tokenized {
  const known = new Set(vocab)
  const words = splitWords(text)
  const ids = encode(text, vocab)
  return {
    ids: ids.slice(0, maxTokens),
    unknown: [...new Set(words.slice(0, maxTokens - 1).filter((w) => !known.has(w)))],
    dropped: Math.max(0, ids.length - maxTokens),
  }
}
