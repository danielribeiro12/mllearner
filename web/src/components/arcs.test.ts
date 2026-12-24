import { expect, it } from 'vitest'
import { arcBetween, layoutWords, maxArcHeight } from './arcs'

const { words, width } = layoutWords(['<bos>', 'the', 'mouse', 'ate', 'the'], 20)
const span = words[4].x - words[0].x

it('lays words out left to right without overlap', () => {
  for (let i = 1; i < words.length; i++) {
    expect(words[i].x - words[i].w / 2).toBeGreaterThan(words[i - 1].x + words[i - 1].w / 2)
  }
  expect(words[4].x + words[4].w / 2).toBeLessThan(width)
})

it('starts at the reader and points at the word it reads', () => {
  const a = arcBetween(words[4], words[2], 100, -1, span, 10)
  expect(a.d.startsWith(`M${words[4].x} 100`)).toBe(true)
  expect(a.tip).toEqual({ x: words[2].x, y: 98 })
})

it('draws longer reaches higher, within the row height, so arcs nest instead of crossing', () => {
  const peak = (k: number) => 100 - arcBetween(words[4], words[k], 100, -1, span, 10).label.y
  expect(peak(0)).toBeGreaterThan(peak(1))
  expect(peak(1)).toBeGreaterThan(peak(3))
  expect(peak(0)).toBeLessThanOrEqual(maxArcHeight(span))
})
