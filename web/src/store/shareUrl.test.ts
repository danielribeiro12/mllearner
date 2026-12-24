import { describe, expect, it } from 'vitest'
import { knockoutUnits } from '../engine'
import { paramToUnit, readExperiment, unitToParam, withDetail, writeExperiment } from './shareUrl'

const UNITS = knockoutUnits(2, 2)

describe('experiment links', () => {
  it('round-trips every part of the model', () => {
    for (const u of UNITS) expect(paramToUnit(unitToParam(u))).toBe(u)
    expect(unitToParam('block.0.attn.head.1')).toBe('block1.attn.head2')
  })

  it.each([
    { text: null, knockouts: [] },
    { text: '', knockouts: [] },
    { text: 'the cat, the dog .', knockouts: [] },
    { text: 'the mouse ate the', knockouts: ['block.0.attn', 'block.1.mlp.skip'] },
  ])('round-trips $text with $knockouts', (e) => {
    const back = readExperiment(writeExperiment('', e), UNITS)
    expect(back.text).toBe(e.text)
    expect(back.knockouts.sort()).toEqual(e.knockouts.sort())
  })

  it('writes a readable link and nothing for the default', () => {
    expect(writeExperiment('', { text: 'the mouse ate the', knockouts: ['block.0.attn', 'block.0.mlp'] })).toBe(
      '?text=the+mouse+ate+the&off=block1.attn,block1.mlp',
    )
    expect(writeExperiment('?text=x&off=block1.attn', { text: null, knockouts: [] })).toBe('')
  })

  it('opens and closes a zoomed-in view without touching the experiment', () => {
    const search = '?text=a+cat&off=block1.attn,block1.mlp'
    expect(withDetail(search, 'scores')).toBe(`${search}&zoom=scores`)
    expect(withDetail(`${search}&zoom=scores`, null)).toBe(search)
    expect(withDetail('', null)).toBe('')
  })

  it('keeps other parameters', () => {
    expect(writeExperiment('?utm_source=x', { text: 'a cat', knockouts: [] })).toBe('?utm_source=x&text=a+cat')
  })

  it('ignores parts the model does not have, and trims endless text', () => {
    expect(readExperiment('?off=block9.attn,nope,block2.attn', UNITS).knockouts).toEqual(['block.1.attn'])
    expect(readExperiment(`?text=${'a'.repeat(5000)}`, UNITS).text!.length).toBeLessThan(500)
  })
})
