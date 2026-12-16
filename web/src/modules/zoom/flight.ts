/**
 * Camera geometry for the zoom: one view is a box inside its parent, and the
 * camera flies from the parent (z = 0) into the box until it fills the child's
 * frame (z = 1). Both views are placed from the same box rect at every z, so the
 * child stays glued inside the box the whole way.
 */

export interface Rect {
  x: number
  y: number
  w: number
  h: number
}

export interface Shot {
  /** The box in the parent view, on screen, with the parent at rest. */
  box: Rect
  /** Where the child view sits at rest (its top-left and width). */
  frame: Rect
  /** The parent view's top-left at rest. */
  parent: { x: number; y: number }
}

export interface Placement {
  x: number
  y: number
  scale: number
}

/**
 * The box's rect on screen at camera position z. The scale grows
 * geometrically (a steady flight) and the box slides toward the frame in step
 * with it, which keeps one point of the parent fixed, as a real zoom does.
 */
export function boxAt(shot: Shot, z: number): Rect {
  const { box, frame } = shot
  const w = box.w * Math.pow(frame.w / box.w, z)
  const t = Math.abs(frame.w - box.w) < 1e-6 ? z : (w - box.w) / (frame.w - box.w)
  const h = box.h + (frame.h - box.h) * t
  return { x: box.x + (frame.x - box.x) * t, y: box.y + (frame.y - box.y) * t, w, h }
}

/** Transform (origin top-left) that puts the parent's box at boxAt(z). */
export function parentAt(shot: Shot, z: number): Placement {
  const r = boxAt(shot, z)
  const scale = r.w / shot.box.w
  const { box, parent } = shot
  return { x: r.x - parent.x - scale * (box.x - parent.x), y: r.y - parent.y - scale * (box.y - parent.y), scale }
}

/** Transform (origin top-left) that shrinks the child view into boxAt(z). */
export function childAt(shot: Shot, z: number): Placement {
  const r = boxAt(shot, z)
  return { x: r.x - shot.frame.x, y: r.y - shot.frame.y, scale: r.w / shot.frame.w }
}

/** 0 below a, 1 above b, smooth in between. */
export function smoothstep(a: number, b: number, z: number): number {
  const t = Math.min(1, Math.max(0, (z - a) / (b - a)))
  return t * t * (3 - 2 * t)
}

/** True when `path` is strictly inside `ancestor` ("/block/1/mlp" is inside "/block/1" and "/"). */
export function isInside(path: string, ancestor: string): boolean {
  if (path === ancestor) return false
  return ancestor === '/' ? path !== '/' : path.startsWith(`${ancestor}/`)
}

/**
 * Of the zoom targets on screen, the one that leads toward `path`: the
 * longest target that is `path` or contains it, but is deeper than `from`.
 */
export function bestTarget(targets: string[], path: string, from: string): string | null {
  let best: string | null = null
  for (const t of targets) {
    const leads = t === path || isInside(path, t)
    if (leads && isInside(t, from) && (!best || t.length > best.length)) best = t
  }
  return best
}
