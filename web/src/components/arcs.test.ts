import { expect, it } from 'vitest'
import { arcBetween, maxArcHeight, type ArcWord } from './arcs'

const words: ArcWord[] = [60, 150, 250, 350, 440].map((x) => ({ x, w: 60 }))
const span = words[4].x - words[0].x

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
