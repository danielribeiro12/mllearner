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
