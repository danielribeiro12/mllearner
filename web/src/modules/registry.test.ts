import { describe, expect, it } from 'vitest'
import { ALL_MODULES, danglingChildren, getModule } from './index'

describe('module registry', () => {
  it('has unique ids', () => {
    const ids = ALL_MODULES.map((m) => m.id)
    expect(new Set(ids).size).toBe(ids.length)
  })

  it('registers every shipped module', () => {
    for (const m of ALL_MODULES) expect(getModule(m.id)).toBe(m)
    expect(() => getModule('nope')).toThrow(/no VizModule/)
  })

  it('has no child links to unregistered modules', () => {
    expect(danglingChildren()).toEqual([])
  })
})
