import { describe, expect, it } from 'vitest'
import { tokenize } from './tokenizer'

const vocab = ['<bos>', '<unk>', '.', 'the', 'cat', 'sat']

describe('tokenize', () => {
  it('marks unknown words once and keeps <bos> first', () => {
    const t = tokenize('The zebra sat. zebra', vocab, 16)
    expect(t.ids).toEqual([0, 3, 1, 5, 2, 1])
    expect(t.unknown).toEqual(['zebra'])
    expect(t.dropped).toBe(0)
  })

  it('trims to the context length', () => {
    const t = tokenize('the cat sat the cat sat', vocab, 4)
    expect(t.ids).toEqual([0, 3, 4, 5])
    expect(t.dropped).toBe(3)
  })

  it('gives just <bos> for empty text', () => {
    expect(tokenize('  ', vocab, 16).ids).toEqual([0])
  })
})
