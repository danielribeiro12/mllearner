import { scaleDiverging } from 'd3-scale'
import { interpolateRdBu } from 'd3-scale-chromatic'

/** Fill for masked (-Infinity) cells. */
export const MASKED_FILL = '#d9d9de'

/** Largest finite |value|, the default symmetric range of a grid's color scale. */
export function maxAbsFinite(data: ArrayLike<number>): number {
  let m = 0
  for (let i = 0; i < data.length; i++) {
    const v = Math.abs(data[i])
    if (Number.isFinite(v) && v > m) m = v
  }
  return m
}

/** Blue for negative, white for zero, red for positive; symmetric around 0. */
export function divergingColor(maxAbs: number): (v: number) => string {
  const m = maxAbs > 0 ? maxAbs : 1
  const scale = scaleDiverging<string>((t) => interpolateRdBu(1 - t)).domain([-m, 0, m]).clamp(true)
  return (v) => (Number.isFinite(v) ? scale(v) : MASKED_FILL)
}

/**
 * One hue per token position, the same at every zoom level. The hues avoid
 * the red and blue of the value scale so a token color never reads as a value.
 */
const TOKEN_HUES = [150, 55, 295, 95, 190, 335, 75, 165, 275, 120, 205, 350, 85, 135, 310, 180]

/** The token's ink color, or its pale background tint. */
export function tokenColor(position: number, variant: 'ink' | 'tint' = 'ink'): string {
  const hue = TOKEN_HUES[position % TOKEN_HUES.length]
  return variant === 'ink' ? `oklch(0.5 0.13 ${hue})` : `oklch(0.95 0.035 ${hue})`
}

/** Diagram part kinds. One muted hue each, at the same lightness and chroma, so no kind shouts. */
export type Kind = 'model' | 'embed' | 'block' | 'attn' | 'norm' | 'ffn' | 'out' | 'op'

const KIND_HUES: Record<Kind, number> = { model: 240, embed: 285, block: 340, attn: 250, norm: 160, ffn: 60, out: 190, op: 305 }

/** bg: a faint tint; border: a soft line; ink: text and the kind's key color. */
export const KIND_COLORS = Object.fromEntries(
  Object.entries(KIND_HUES).map(([k, h]) => [
    k,
    { bg: `oklch(0.982 0.012 ${h})`, border: `oklch(0.84 0.05 ${h})`, ink: `oklch(0.47 0.11 ${h})` },
  ]),
) as Record<Kind, { bg: string; border: string; ink: string }>
