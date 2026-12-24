import { describe, expect, it } from 'vitest'
import { bestTarget, boxAt, childAt, isInside, parentAt, type Shot } from './flight'

const shot: Shot = {
  box: { x: 300, y: 400, w: 200, h: 80 },
  frame: { x: 28, y: 120, w: 1400, h: 700 },
  parent: { x: 28, y: -200 },
  child: { x: 28, y: 120 },
}
const mid = (r: { x: number; y: number; w: number; h: number }) => ({ x: r.x + r.w / 2, y: r.y + r.h / 2 })

describe('camera', () => {
  it('starts at the box and ends at the window', () => {
    expect(boxAt(shot, 0)).toEqual(shot.box)
    const end = boxAt(shot, 1)
    expect(end.x).toBeCloseTo(28)
    expect(end.y).toBeCloseTo(120)
    expect(end.w).toBeCloseTo(1400)
  })

  it('leaves the parent at rest at z = 0 and the child at rest at z = 1', () => {
    expect(parentAt(shot, 0)).toEqual({ x: 0, y: 0, scale: 1 })
    const c = childAt(shot, 1)
    expect(c.x).toBeCloseTo(0)
    expect(c.y).toBeCloseTo(0)
    expect(c.scale).toBeCloseTo(1)
  })

  it('flies into the middle of the box: its center lands on the window center', () => {
    const p = parentAt(shot, 1)
    const b = mid(shot.box)
    const f = mid(shot.frame)
    expect(shot.parent.x + p.x + p.scale * (b.x - shot.parent.x)).toBeCloseTo(f.x)
    expect(shot.parent.y + p.y + p.scale * (b.y - shot.parent.y)).toBeCloseTo(f.y)
  })

  it('keeps the child centered in the box in the parent at every z', () => {
    const b = mid(shot.box)
    const f = mid(shot.frame)
    for (const z of [0, 0.1, 0.37, 0.5, 0.82, 1]) {
      const p = parentAt(shot, z)
      const c = childAt(shot, z)
      // Where the parent puts its box's center, and where the child puts its window's center.
      const px = shot.parent.x + p.x + p.scale * (b.x - shot.parent.x)
      const py = shot.parent.y + p.y + p.scale * (b.y - shot.parent.y)
      expect(shot.child.x + c.x + c.scale * (f.x - shot.child.x)).toBeCloseTo(px)
      expect(shot.child.y + c.y + c.scale * (f.y - shot.child.y)).toBeCloseTo(py)
      expect(c.scale * shot.frame.w).toBeCloseTo(p.scale * shot.box.w)
    }
  })

  it('zooms at a steady rate', () => {
    const w = [0, 0.25, 0.5, 0.75, 1].map((z) => boxAt(shot, z).w)
    const ratios = w.slice(1).map((v, i) => v / w[i])
    for (const r of ratios) expect(r).toBeCloseTo(ratios[0])
  })
})

describe('paths', () => {
  it('knows which views are inside which', () => {
    expect(isInside('/block/1', '/')).toBe(true)
    expect(isInside('/block/1/mlp', '/block/1')).toBe(true)
    expect(isInside('/block/10', '/block/1')).toBe(false)
    expect(isInside('/', '/')).toBe(false)
  })

  it('picks the deepest box on screen that leads to the destination', () => {
    const targets = ['/embed', '/block/1', '/block/1/attention', '/block/2']
    expect(bestTarget(targets, '/block/1/attention/op/scores', '/')).toBe('/block/1/attention')
    expect(bestTarget(targets, '/block/1/mlp', '/')).toBe('/block/1')
    expect(bestTarget(targets, '/output', '/')).toBe(null)
    expect(bestTarget(['/block/1', '/block/1/mlp'], '/block/1/mlp', '/block/1')).toBe('/block/1/mlp')
  })
})
