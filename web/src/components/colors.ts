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

/** Diagram part kinds, each with a pastel fill and a border (as in classic GPT diagrams). */
export type Kind = 'model' | 'embed' | 'block' | 'attn' | 'norm' | 'ffn' | 'out' | 'op'

export const KIND_COLORS: Record<Kind, { bg: string; border: string; ink: string }> = {
  model: { bg: '#e9f2fa', border: '#9cc3df', ink: '#2f5d80' },
  embed: { bg: '#ebebf6', border: '#8d92c6', ink: '#3e4380' },
  block: { bg: '#fbecf5', border: '#d59cc2', ink: '#7a3463' },
  attn: { bg: '#dcebfc', border: '#6f9fdc', ink: '#24548f' },
  norm: { bg: '#def5e5', border: '#5fb784', ink: '#22663d' },
  ffn: { bg: '#fdebdb', border: '#e2a06a', ink: '#87471a' },
  out: { bg: '#d9f1ec', border: '#4fae9c', ink: '#1f6356' },
  op: { bg: '#efeafb', border: '#9d88d4', ink: '#4a3a86' },
}
