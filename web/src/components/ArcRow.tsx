import { useLayoutEffect, useRef, useState, type CSSProperties } from 'react'
import { arcBetween, maxArcHeight, type ArcWord } from '../../components/arcs'
import { tokenColor } from '../../components/colors'
import { formatPct } from '../../components/display'
import type { Trace } from '../../engine'
import { Word } from './Word'

interface ArcRowProps {
  trace: Trace
  /** Head 1 (0) is drawn above the words, head 2 (1) below. */
  heads: readonly number[]
  /** The word whose arrows are drawn, or null before there are any. */
  reader: number | null
  /** Words whose arrows stay behind, faintly. */
  seen?: readonly number[]
  picked?: readonly number[]
  onPick?(position: number): void
  /** The first position shown: 1 leaves out the start marker. */
  from?: number
  /** Keeps room for both heads, so switching doesn't move the words. */
  roomForBoth?: boolean
  /** Off when the words are already shown elsewhere in the scene. */
  travels?: boolean
}

/** Short sentences on a phone still need arcs tall enough to tell their percentages apart. */
const MIN_HEIGHT = 104

/** The story's words in a row, with attention drawn as arrows that grow from the reader. */
export function ArcRow({ trace, heads, reader, seen = [], picked = [], onPick, from = 0, roomForBoth, travels }: ArcRowProps) {
  const row = useRef<HTMLDivElement>(null)
  const [layout, setLayout] = useState<{ words: ArcWord[]; width: number; height: number } | null>(null)

  // The words are ordinary elements that wrap and resize with the page, so the arrows follow measured places.
  useLayoutEffect(() => {
    const el = row.current
    if (!el) return
    const measure = () => {
      const chips = [...el.children] as HTMLElement[]
      setLayout({
        words: chips.map((c) => ({ x: c.offsetLeft + c.offsetWidth / 2, w: c.offsetWidth })),
        width: el.offsetWidth,
        height: el.offsetHeight,
      })
    }
    measure()
    const watcher = new ResizeObserver(measure)
    watcher.observe(el)
    return () => watcher.disconnect()
  }, [trace, from])

  const T = trace.tokens.length
  const words = layout?.words ?? []
  const span = Math.max(1, (words.at(-1)?.x ?? 1) - (words[0]?.x ?? 0))
  const tallest = Math.max(MIN_HEIGHT, maxArcHeight(span))
  const room = tallest + 24
  const above = roomForBoth || heads.includes(0) ? room : 0
  const below = roomForBoth || heads.includes(1) ? room : 0
  const readers = [...seen.filter((q) => q !== reader), ...(reader === null ? [] : [reader])]

  return (
    <div className="arc-row" style={{ paddingTop: above, paddingBottom: below }}>
      {layout && (
        <svg width={layout.width} height={above + layout.height + below} aria-hidden>
          {heads.flatMap((h) => {
            const dir = h === 0 ? -1 : 1
            const y = h === 0 ? above : above + layout.height
            const weights = trace.get(`block.0.attn.head.${h}.weights`).data
            return readers.flatMap((q) =>
              Array.from({ length: q + 1 - from }, (_, n) => {
                const k = n + from
                const w = weights[q * T + k]
                const strong = q === reader
                const size = strong ? 6 + 9 * w : 0
                const { d, tip, label } = arcBetween(words[q - from], words[k - from], y, dir, span, size, tallest)
                return (
                  <g key={`${trace.tokens[2]}-${h}-${q}-${k}-${strong}`} className={strong ? 'j-arc' : 'j-arc faint'} style={{ '--order': q - k } as CSSProperties}>
                    <path d={d} pathLength={1} style={{ stroke: strong ? tokenColor(k) : '#78716c', strokeWidth: strong ? 1 + 11 * w : 0.8 + 3 * w, opacity: strong ? 0.25 + 0.75 * Math.sqrt(w) : 0.08 + 0.22 * w }} />
                    {strong && (
                      <polygon points={`${tip.x},${tip.y} ${tip.x - size * 0.65},${tip.y + dir * size} ${tip.x + size * 0.65},${tip.y + dir * size}`} fill={tokenColor(k)} style={{ opacity: 0.25 + 0.75 * Math.sqrt(w) }} />
                    )}
                    {strong && w >= 0.05 && (
                      <text x={label.x} y={label.y} textAnchor={label.anchor}>
                        {formatPct(w)}
                      </text>
                    )}
                  </g>
                )
              }),
            )
          })}
        </svg>
      )}
      <div className="j-words" ref={row}>
        {trace.tokens.slice(from).map((t, n) => {
          const i = n + from
          return <Word key={i} token={t} position={i} travels={travels} state={i === reader ? 'lit' : picked.includes(i) ? 'picked' : undefined} onClick={onPick && (() => onPick(i))} />
        })}
      </div>
    </div>
  )
}
