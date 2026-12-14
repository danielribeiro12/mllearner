import { expect, it } from 'vitest'
import { knockoutUnits } from '../engine'
import { unitLabel } from './knockouts'

it('describes every knockout unit in words', () => {
  const labels = knockoutUnits(2, 2).map(unitLabel)
  expect(labels).toContain('head 2 in block 1’s attention')
  expect(labels).toContain('skip around block 2’s feed-forward')
  expect(labels).toContain('block 1’s attention')
  for (const l of labels) expect(l).not.toMatch(/^block\.\d/)
})
