import { useLayoutEffect, useRef, useState } from 'react'
import type { Trace } from '../engine'
import { arcBetween, CHIP_H, layoutWords, maxArcHeight } from './arcs'
import { tokenColor } from './colors'
import { formatPct, rowOf, topK, wordLabel } from './display'
import { useIsNarrow } from './useIsNarrow'
import './arcs.css'

interface AttentionArcsProps {
  trace: Trace
  /** The attention layer, e.g. "block.0.attn". */
  scope: string
  /** The reading word whose arrows are drawn strongly. */
  selected: number
  /** Makes the words clickable; hovering one previews its arrows. */
  onSelect?(position: number): void
  /** Makes the selected word's percentages clickable: (head, word read). */
  onPair?(head: number, read: number): void
  /** Knockout units that are switched off; their arrows turn gray and dashed. */
  off?: readonly string[]
}

/** Weights below this get no percentage, to keep the diagram readable. */
const LABEL_FROM = 0.05

/**
 * Who looks at whom: an arrow from each word to every word it reads, thicker
 * for more attention. Head 1 arcs above the words and head 2 below. Every
 * width is a traced attention weight, so it follows the sentence and switches.
 */
export function AttentionArcs({ trace, scope, selected, onSelect, onPair, off = [] }: AttentionArcsProps) {
  const narrow = useIsNarrow()
  const [hovered, setHovered] = useState<number | null>(null)
  const scroller = useRef<HTMLDivElement>(null)
  const tokens = trace.tokens.map(wordLabel)
  const T = tokens.length
  const reader = hovered !== null && hovered < T ? hovered : selected
  const { words, width } = layoutWords(tokens, narrow ? 12 : T <= 6 ? 44 : 22)
  const span = Math.max(1, words[T - 1].x - words[0].x)
  const room = maxArcHeight(span) + 22
  const height = 2 * room + CHIP_H
  const heads = ([-1, 1] as const).map((dir, h) => ({
    dir,
    name: `Head ${h + 1}`,
    weights: trace.get(`${scope}.head.${h}.weights`).data,
    isOff: off.includes(scope) || off.includes(`${scope}.head.${h}`),
  }))

  // A long sentence scrolls sideways on a phone: keep the reading word in sight.
  const readerX = words[selected].x / width
  useLayoutEffect(() => {
    const el = scroller.current
    if (el) el.scrollLeft = readerX * el.scrollWidth - el.clientWidth * 0.75
  }, [readerX])

  return (
    <figure className="arcs">
      <div className="arcs-scroll" ref={scroller}>
        <svg viewBox={`0 0 ${width} ${height}`} style={{ width: `min(100%, ${width * 1.15}px)`, minWidth: width * 0.7 }} role="group" aria-label="Attention as arrows between words">
          {heads.map(({ dir, name, weights, isOff }, h) => {
            const y = dir < 0 ? room : room + CHIP_H
            const pairs = tokens.flatMap((_, q) => Array.from({ length: q + 1 }, (_, k) => ({ q, k, w: weights[q * T + k] })))
            // The reading word's arrows go on top, strongest last.
            pairs.sort((a, b) => Number(a.q === reader) - Number(b.q === reader) || (a.q === reader ? a.w - b.w : 0))
            return (
              <g key={name} className={isOff ? 'arcs-head off' : 'arcs-head'}>
                <text x={4} y={dir < 0 ? 14 : height - 6} className="arcs-name">
                  {name}
                  {isOff && ' (off)'}
                </text>
                {pairs.map(({ q, k, w }) => {
                  const strong = q === reader
                  const size = strong ? 6 + 8 * w : 0
                  const { d, tip } = arcBetween(words[q], words[k], y, dir, span, size)
                  const color = isOff ? '#a8a29e' : tokenColor(k)
                  return (
                    <g key={`${q}-${k}`} className={strong ? 'arc strong' : 'arc'} style={{ opacity: strong ? 0.2 + 0.8 * Math.sqrt(w) : 0.06 + 0.16 * w }}>
                      <path d={d} style={{ stroke: strong ? color : '#78716c', strokeWidth: strong ? 0.8 + 10 * w : 0.8 + 2.5 * w }} />
                      {strong && (
                        <polygon
                          points={`${tip.x},${tip.y} ${tip.x - size * 0.65},${tip.y + dir * size} ${tip.x + size * 0.65},${tip.y + dir * size}`}
                          fill={color}
                        />
                      )}
                    </g>
                  )
                })}
                {pairs
                  .filter(({ q, w }) => q === reader && w >= LABEL_FROM)
                  .map(({ q, k, w }) => {
                    const { label } = arcBetween(words[q], words[k], y, dir, span, 0)
                    const text = (
                      <text key={k} x={label.x} y={label.y} textAnchor={label.anchor} className="arcs-pct">
                        {formatPct(w)}
                      </text>
                    )
                    // Percentages belong to the picked word: while another is only previewed they aren't links.
                    if (!onPair || reader !== selected) return text
                    const open = () => onPair(h, k)
                    return (
                      <g
                        key={k}
                        className="arcs-pair"
                        role="button"
                        tabIndex={0}
                        aria-label={`${name}: how “${tokens[k]}” got ${formatPct(w)}`}
                        onClick={open}
                        onKeyDown={(e) => {
                          if (e.key !== 'Enter' && e.key !== ' ') return
                          e.preventDefault()
                          open()
                        }}
                      >
                        <rect x={label.x - (label.anchor === 'middle' ? 22 : 4)} y={label.y - 17} width={44} height={25} rx={6} />
                        {text}
                      </g>
                    )
                  })}
              </g>
            )
          })}
          {tokens.map((t, i) => {
            const { x, w } = words[i]
            const active = i === reader
            const chip = (
              <>
                <rect x={x - w / 2} y={room} width={w} height={CHIP_H} rx={5} fill={tokenColor(i, active ? 'ink' : 'tint')} stroke={tokenColor(i)} />
                <text x={x} y={room + 19} textAnchor="middle" fill={active ? '#fff' : tokenColor(i)} className="arcs-word">
                  {t}
                </text>
              </>
            )
            return onSelect ? (
              <g
                key={i}
                className="arcs-chip"
                role="button"
                tabIndex={0}
                aria-pressed={i === selected}
                aria-label={`Show what “${t}” at position ${i} looks at`}
                onClick={() => onSelect(i)}
                onPointerEnter={(e) => e.pointerType === 'mouse' && setHovered(i)}
                onPointerLeave={() => setHovered(null)}
                onKeyDown={(e) => {
                  if (e.key !== 'Enter' && e.key !== ' ') return
                  e.preventDefault()
                  onSelect(i)
                }}
              >
                {chip}
              </g>
            ) : (
              <g key={i}>{chip}</g>
            )
          })}
        </svg>
      </div>
      <figcaption aria-live="polite">
        {heads.map(({ name, weights, isOff }) => {
          const row = rowOf(weights, T, reader)
          const [top] = topK(row, 1)
          return (
            <span key={name}>
              <b>{name}:</b>{' '}
              {isOff
                ? 'switched off, so what it finds is thrown away.'
                : `“${tokens[reader]}” looks most at ${top === reader ? 'itself' : `“${tokens[top]}”`} (${formatPct(row[top])}).`}
            </span>
          )
        })}
      </figcaption>
    </figure>
  )
}

interface MiniArcsProps extends Pick<AttentionArcsProps, 'trace' | 'scope' | 'selected'> {
  x: number
  y: number
  w: number
  h: number
}

/** AttentionArcs as a thumbnail inside a larger SVG: a dot per word, and the selected word's links to earlier ones. */
export function MiniArcs({ trace, scope, selected, x, y, w, h }: MiniArcsProps) {
  const T = trace.tokens.length
  const step = T > 1 ? Math.min(26, (w - 12) / (T - 1)) : 0
  const dots = trace.tokens.map((_, i) => ({ x: x + 6 + i * step, w: 0 }))
  const mid = y + h / 2
  return (
    <g pointerEvents="none" className="arcs-mini">
      {([-1, 1] as const).map((dir, head) => {
        const row = rowOf(trace.get(`${scope}.head.${head}.weights`).data, T, selected)
        return dots.slice(0, selected).map((dot, k) => {
          const rise = mid + dir * (6 + ((h / 2 - 8) * (selected - k)) / Math.max(1, T - 1)) * (4 / 3)
          return (
            <path
              key={`${head}-${k}`}
              d={`M${dots[selected].x} ${mid}C${dots[selected].x} ${rise} ${dot.x} ${rise} ${dot.x} ${mid}`}
              style={{ stroke: tokenColor(k), strokeWidth: 0.5 + 4 * row[k], opacity: 0.15 + 0.85 * Math.sqrt(row[k]) }}
            />
          )
        })
      })}
      {dots.map((dot, i) => (
        <circle key={i} cx={dot.x} cy={mid} r={i === selected ? 5 : 3.5} fill={tokenColor(i)} stroke="#fff" />
      ))}
    </g>
  )
}
