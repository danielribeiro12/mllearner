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
  /** The window the camera films: where the box ends up, filling its width. */
  frame: Rect
  /** The parent view's top-left at rest. */
  parent: { x: number; y: number }
  /** The child view's top-left at rest. */
  child: { x: number; y: number }
}

export interface Placement {
  x: number
  y: number
  scale: number
}

const center = (r: Rect) => ({ x: r.x + r.w / 2, y: r.y + r.h / 2 })

/**
 * The box's rect on screen at camera position z. The scale grows
 * geometrically (a steady flight) and the box's center slides to the window's
 * center in step with it, so the camera flies into the middle of the box.
 */
export function boxAt(shot: Shot, z: number): Rect {
  const { box, frame } = shot
  const w = box.w * Math.pow(frame.w / box.w, z)
  const t = Math.abs(frame.w - box.w) < 1e-6 ? z : (w - box.w) / (frame.w - box.w)
  const h = box.h + (frame.h - box.h) * t
  const b = center(box)
  const f = center(frame)
  const cx = b.x + (f.x - b.x) * t
  const cy = b.y + (f.y - b.y) * t
  return { x: cx - w / 2, y: cy - h / 2, w, h }
}

/** Transform (origin top-left) that puts the parent's box, centered, at boxAt(z). */
export function parentAt(shot: Shot, z: number): Placement {
  const r = center(boxAt(shot, z))
  const scale = boxAt(shot, z).w / shot.box.w
  const b = center(shot.box)
  const { parent } = shot
  return { x: r.x - parent.x - scale * (b.x - parent.x), y: r.y - parent.y - scale * (b.y - parent.y), scale }
}

/** Transform (origin top-left) that shrinks the child's window, centered, into boxAt(z). */
export function childAt(shot: Shot, z: number): Placement {
  const at = boxAt(shot, z)
  const r = center(at)
  const scale = at.w / shot.frame.w
  const f = center(shot.frame)
  const { child } = shot
  return { x: r.x - child.x - scale * (f.x - child.x), y: r.y - child.y - scale * (f.y - child.y), scale }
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
