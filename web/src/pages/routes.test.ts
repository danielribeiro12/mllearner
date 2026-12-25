import { describe, expect, it } from 'vitest'
import { blockPath, depthOf, movedTo, PAGES, resolve } from './routes'

describe('routes', () => {
  it('resolves every page, with or without a trailing slash', () => {
    for (const p of PAGES) {
      expect(resolve(p.path, 2)?.page.id).toBe(p.id)
      expect(resolve(`${p.path}/`, 2)?.page.id).toBe(p.id)
    }
  })

  it('uses 1-based block numbers and rejects blocks the model lacks', () => {
    expect(blockPath('neurons', 1)).toBe('/neurons/2')
    expect(resolve('/attention/2', 2)).toMatchObject({ page: { id: 'attention' }, block: 1 })
    for (const bad of ['/attention/0', '/attention/3', '/attention/x', '/words/1', '/nope']) expect(resolve(bad, 2)).toBeNull()
  })

  it.each([
    ['/block/1/attention', '/attention/1'],
    ['/block/2/attention/op/head.0.scores', '/attention/2'],
    ['/block/2/mlp', '/neurons/2'],
    ['/block/1', '/attention/1'],
    ['/block/1/norm/mlp', '/attention/1'],
    ['/embed', '/words'],
    ['/output', '/prediction'],
    ['/token', '/prediction'],
    ['/generate', '/write'],
  ])('sends old link %s to %s', (from, to) => {
    expect(movedTo(from)).toBe(to)
    expect(resolve(to, 2)).not.toBeNull()
  })

  it('sends the old challenge into the journey, which now ends with it', () => {
    expect(movedTo('/challenge')).toBe('/journey')
  })

  it('leaves current pages alone', () => {
    for (const p of PAGES) expect(movedTo(p.path)).toBeNull()
  })
})

it('orders the site from the introduction, through the journey, to the last page', () => {
  const depths = ['/', '/journey/finish-the-sentence', ...PAGES.map((p) => p.path)].map(depthOf)
  expect([...depths].sort((a, b) => a - b)).toEqual(depths)
  expect(new Set(depths).size).toBe(depths.length)
  expect(depthOf('/attention/2')).toBe(depthOf('/attention'))
})
