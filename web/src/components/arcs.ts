/** Layout for AttentionArcs: words on a line, one arc per (reader, read word) pair. Positions only, no model values. */
export interface ArcWord {
  /** Center of the word's chip. */
  x: number
  w: number
}

export const CHIP_H = 28
const PAD = 44 // room for the first and last word's own loop and its label

/** Words in a row, sized for 14px monospace text. */
export function layoutWords(tokens: readonly string[], gap: number): { words: ArcWord[]; width: number } {
  let left = PAD
  const words = tokens.map((t) => {
    const w = t.length * 8.5 + 18
    const word = { x: left + w / 2, w }
    left += w + gap
    return word
  })
  return { words, width: left - gap + PAD }
}

/** Height of the tallest arc in a row whose first and last words are `span` apart. */
export const maxArcHeight = (span: number) => Math.min(130, Math.max(46, span * 0.36))

export interface Arc {
  d: string
  /** Where the arrow's point lands. */
  tip: { x: number; y: number }
  label: { x: number; y: number; anchor: 'middle' | 'start' }
}

/**
 * An arc from the reader's chip to the word it reads, leaving and landing
 * vertically. `dir` is −1 for arcs above the words and 1 for arcs below;
 * `y` is the chip edge they start from. The line stops `head` short of the
 * word to leave room for the arrowhead. `tallest` is the height of the longest
 * reach.
 */
export function arcBetween(from: ArcWord, to: ArcWord, y: number, dir: 1 | -1, span: number, head: number, tallest = maxArcHeight(span)): Arc {
  const tipY = y + dir * 2
  const base = tipY + dir * head
  if (from === to) {
    // A word reading itself: a small loop on its right-hand side.
    const [x0, x1] = [from.x + 2, from.x + 16]
    const c = y + dir * 32
    return {
      d: `M${x0} ${y}C${x0} ${c} ${x1} ${c} ${x1} ${base}`,
      tip: { x: x1, y: tipY },
      label: { x: x1 + 9, y: y + dir * 17 + 4, anchor: 'start' },
    }
  }
  const h = 26 + (tallest - 26) * Math.pow(Math.abs(from.x - to.x) / span, 0.8)
  // A cubic with both control points this far out peaks at height h.
  const c = y + (dir * h * 4) / 3
  return {
    d: `M${from.x} ${y}C${from.x} ${c} ${to.x} ${c} ${to.x} ${base}`,
    tip: { x: to.x, y: tipY },
    label: { x: (from.x + to.x) / 2, y: y + dir * h + 4, anchor: 'middle' },
  }
}
