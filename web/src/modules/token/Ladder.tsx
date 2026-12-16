import type { MouseEvent } from 'react'
import { divergingColor, maxAbsFinite } from '../../components/colors'
import { formatPct, topK } from '../../components/display'
import { useZoomTo } from '../zoom/useZoomTo'
import type { Stop } from './journey'

const CELL = 11

/** One row per step up the residual stream: the vector, the edit, and the logit-lens guess. */
export function Ladder({ stops, vocab, answer }: { stops: Stop[]; vocab: readonly string[]; answer: number }) {
  const zoomTo = useZoomTo()
  const color = divergingColor(Math.max(...stops.map((s) => maxAbsFinite(s.vector))))
  const maxSize = Math.max(...stops.map((s) => Math.max(s.size, s.edit ?? 0)))
  return (
    <table className="ladder">
      <thead>
        <tr>
          <th>Step</th>
          <th>The token’s vector after it</th>
          <th>Size of the edit (bar) and of the vector</th>
          <th>Next word, if the model stopped here</th>
        </tr>
      </thead>
      <tbody>
        {stops.map((s) => (
          <tr key={s.point}>
            <td>
              <a
                href={s.path}
                data-zoom-to={s.path}
                onClick={(e: MouseEvent<HTMLAnchorElement>) => {
                  e.preventDefault()
                  zoomTo(s.path, e.currentTarget)
                }}
              >
                {s.title}
              </a>
            </td>
            <td>
              <svg width={s.vector.length * CELL} height={CELL + 2} role="img" aria-label={`vector of ${s.vector.length} numbers`}>
                {[...s.vector].map((x, i) => (
                  <rect key={i} x={i * CELL} y={1} width={CELL - 1} height={CELL} rx={1.5} fill={color(x)}>
                    <title>{x.toFixed(3)}</title>
                  </rect>
                ))}
              </svg>
            </td>
            <td>
              <div className="size-cell">
                <span className="size-track">
                  <span className="size-vector" style={{ width: `${(s.size / maxSize) * 100}%` }} />
                  {s.edit !== null && <span className="size-edit" style={{ width: `${(s.edit / maxSize) * 100}%` }} />}
                </span>
                <span className="size-text">
                  {s.edit === null ? 'start' : `edit ${s.edit.toFixed(1)}`} · length {s.size.toFixed(1)}
                </span>
              </div>
            </td>
            <td>
              <div className="lens-cell">
                {topK(s.lens, 3).map((id) => (
                  <span key={id} className={id === answer ? 'lens-word answer' : 'lens-word'}>
                    {vocab[id]} <small>{formatPct(s.lens[id])}</small>
                  </span>
                ))}
              </div>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}
