import { useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from 'react'
import type { Trace } from '../engine'
import { arcBetween, maxArcHeight, type ArcWord } from './arcs'
import { tokenColor } from './colors'
import { formatPct, wordLabel } from './display'
import { Word } from './Word'

interface ArcRowProps {
  trace: Trace
  /** The attention layer. */
  scope?: string
  /** Head 1 (0) is drawn above the words, head 2 (1) below. */
  heads: readonly number[]
  /** The word whose arrows are drawn, or null before there are any. */
  reader: number | null
  /** Words whose arrows stay behind, faintly. */
  seen?: readonly number[]
  picked?: readonly number[]
  onPick?(position: number): void
  /** Shows a word's arrows while the pointer is on it. */
  preview?: boolean
  /** Makes the reader's percentages clickable: (head, word read). */
  onPair?(head: number, read: number): void
  /** Knockout units that are switched off; their arrows turn gray and dashed. */
  off?: readonly string[]
  /** The first position shown: 1 leaves out the start marker. */
  from?: number
  /** The last position shown; later words keep their place but aren't there yet. */
  until?: number
  /** Keeps room for both heads, so switching doesn't move the words. */
  roomForBoth?: boolean
  /** Writes "Head 1" and "Head 2" next to their arrows. */
  names?: boolean
  /** Off when the words are already shown elsewhere on the screen. */
  travels?: boolean
  /** Something after the last word, like the space for the next one. */
  children?: ReactNode
}

/** Short sentences on a phone still need arcs tall enough to tell their percentages apart. */
const MIN_HEIGHT = 104
/** Weights below this get no percentage, to keep the picture readable. */
const LABEL_FROM = 0.05
/** Sentences longer than this get smaller words. */
const MANY = 8

/** A sentence with its attention drawn as arrows that grow from the reading word. */
export function ArcRow({
  trace, scope = 'block.0.attn', heads, reader, seen = [], picked = [], onPick, preview, onPair, off = [], from = 0, until, roomForBoth, names, travels, children,
}: ArcRowProps) {
  const row = useRef<HTMLDivElement>(null)
  const scroller = useRef<HTMLDivElement>(null)
  const [hovered, setHovered] = useState<number | null>(null)
  const [layout, setLayout] = useState<{ words: ArcWord[]; width: number; height: number } | null>(null)
  const T = trace.tokens.length
  const count = T - from

  // The words are ordinary elements that resize with the page, so the arrows follow measured places.
  useLayoutEffect(() => {
    const el = row.current
    if (!el) return
    const measure = () => {
      const chips = ([...el.children] as HTMLElement[]).slice(0, count)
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
  }, [trace, count])

  // A long sentence scrolls sideways on a phone: keep the reading word in sight, and the space for the next word.
  const readerX = reader === null ? undefined : layout?.words[reader - from]?.x
  const growing = Boolean(children)
  const width = layout?.width
  useLayoutEffect(() => {
    const el = scroller.current
    if (el && readerX !== undefined && el.scrollWidth > el.clientWidth) el.scrollLeft = growing ? el.scrollWidth : readerX - el.clientWidth * 0.75
  }, [readerX, growing, width])

  const words = layout?.words.length === count ? layout.words : null
  const shown = hovered !== null && hovered < T ? hovered : reader
  const span = words ? Math.max(1, words[count - 1].x - words[0].x) : 1
  const tallest = Math.max(MIN_HEIGHT, maxArcHeight(span))
  const room = tallest + 24
  const above = roomForBoth || heads.includes(0) ? room : 0
  const below = roomForBoth || heads.includes(1) ? room : 0
  // A sentence that is still being written stays centered while it grows.
  const visible = until === undefined ? undefined : words?.[until - from]
  const shift = visible && words ? (words[count - 1].x + words[count - 1].w / 2 - (visible.x + visible.w / 2)) / 2 : 0
  const readers = [...seen.filter((q) => q !== shown), ...(shown === null ? [] : [shown])]

  return (
    <div className="arc-scroll" ref={scroller}>
      <div className={count > MANY ? 'arc-row many' : 'arc-row'} style={{ paddingTop: above, paddingBottom: below, transform: shift ? `translateX(${shift}px)` : undefined }}>
        {layout && words && (
          <svg width={layout.width} height={above + layout.height + below} role={onPair ? 'group' : undefined} aria-label={onPair ? 'Attention' : undefined} aria-hidden={onPair ? undefined : true}>
            {heads.flatMap((h) => {
              const dir = h === 0 ? -1 : 1
              const y = h === 0 ? above : above + layout.height
              const weights = trace.get(`${scope}.head.${h}.weights`).data
              const isOff = off.includes(scope) || off.includes(`${scope}.head.${h}`)
              return readers.flatMap((q) =>
                Array.from({ length: q + 1 - from }, (_, n) => {
                  const k = n + from
                  const w = weights[q * T + k]
                  const strong = q === shown
                  const size = strong ? 6 + 9 * w : 0
                  const { d, tip, label } = arcBetween(words[q - from], words[k - from], y, dir, span, size, tallest)
                  const color = isOff ? '#a8a29e' : tokenColor(k)
                  const clickable = strong && onPair && shown === reader
                  const open = () => onPair?.(h, k)
                  return (
                    <g key={`${h}-${q}-${k}-${strong}-${trace.ids[q]}-${trace.ids[k]}`} className={`arc${strong ? '' : ' faint'}${isOff ? ' off' : ''}`} style={{ '--order': Math.min(q - k, 6) } as CSSProperties}>
                      <path d={d} pathLength={1} style={{ stroke: strong ? color : '#78716c', strokeWidth: strong ? 1 + 11 * w : 0.8 + 3 * w, opacity: strong ? 0.25 + 0.75 * Math.sqrt(w) : 0.08 + 0.22 * w }} />
                      {strong && (
                        <polygon points={`${tip.x},${tip.y} ${tip.x - size * 0.65},${tip.y + dir * size} ${tip.x + size * 0.65},${tip.y + dir * size}`} fill={color} style={{ opacity: 0.25 + 0.75 * Math.sqrt(w) }} />
                      )}
                      {strong && w >= LABEL_FROM && (
                        <g
                          className={clickable ? 'arc-pair' : undefined}
                          {...(clickable && {
                            role: 'button',
                            tabIndex: 0,
                            'aria-label': `Head ${h + 1}: how “${wordLabel(trace.tokens[k])}” got ${formatPct(w)}`,
                            onClick: open,
                            onKeyDown: (e: KeyboardEvent) => {
                              if (e.key !== 'Enter' && e.key !== ' ') return
                              e.preventDefault()
                              open()
                            },
                          })}
                        >
                          {clickable && <rect x={label.x - (label.anchor === 'middle' ? 25 : 5)} y={label.y - 19} width={50} height={28} rx={8} />}
                          <text x={label.x} y={label.y} textAnchor={label.anchor}>
                            {formatPct(w)}
                          </text>
                        </g>
                      )}
                    </g>
                  )
                }),
              )
            })}
          </svg>
        )}
        {names && heads.map((h) => (
          <span key={h} className={h === 0 ? 'arc-name' : 'arc-name below'}>
            Head {h + 1}
          </span>
        ))}
        <div className="words" ref={row}>
          {trace.tokens.slice(from).map((t, n) => {
            const i = n + from
            const state = until !== undefined && i > until ? 'unseen' : i === shown ? 'lit' : picked.includes(i) ? 'picked' : undefined
            return <Word key={i} token={t} position={i} travels={travels} state={state} onClick={onPick && (() => onPick(i))} onHover={preview ? (over) => setHovered(over ? i : null) : undefined} />
          })}
          {children}
        </div>
      </div>
    </div>
  )
}
