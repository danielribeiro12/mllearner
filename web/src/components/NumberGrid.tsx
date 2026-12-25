import { Fragment, type CSSProperties } from 'react'
import { divergingColor, maxAbsFinite, tokenColor } from './colors'
import { formatNum, wordLabel } from './display'

interface NumberGridProps {
  label: string
  data: ArrayLike<number>
  rows: number
  cols: number
  /** Words naming the rows or columns, colored by position when `tokens` is set. */
  rowNames?: readonly string[]
  colNames?: readonly string[]
  /** Which names are words of the sentence, so they get their hues. */
  tokens?: 'rows' | 'cols' | 'both'
  /** Cell size in px. */
  cell: number
  /** The row or column to outline. */
  litRow?: number
  litCol?: number
  picked?: { row: number; col: number }
  onPick?(row: number, col: number): void
  /** Holds the cells back (false), then lets them appear one after another (true). */
  revealed?: boolean
  /** Lets the cells fill in quickly, from the first to the last. */
  wave?: boolean
}

/** A grid of numbers as colored cells: red above zero, blue below. Pickable when `onPick` is given. */
export function NumberGrid({ label, data, rows, cols, rowNames, colNames, tokens, cell, litRow, litCol, picked, onPick, revealed, wave }: NumberGridProps) {
  const color = divergingColor(maxAbsFinite(data))
  const hue = (i: number, on: boolean): CSSProperties | undefined => (on ? { color: tokenColor(i) } : undefined)
  const renderCell = (r: number, c: number) => {
    const v = data[r * cols + c]
    const name = `${rowNames ? `${wordLabel(rowNames[r])}, ` : ''}${colNames ? `${wordLabel(colNames[c])}: ` : ''}${Number.isFinite(v) ? formatNum(v) : 'hidden'}`
    const className = r === litRow || c === litCol ? 'ng-cell lit' : 'ng-cell'
    const style = { background: color(v), '--i': r * cols + c, '--part': (r * cols + c) / (rows * cols) } as CSSProperties
    return onPick ? (
      <button key={`${r}-${c}`} type="button" className={className} style={style} title={name} aria-label={name} aria-pressed={picked?.row === r && picked.col === c} onClick={() => onPick(r, c)} />
    ) : (
      <span key={`${r}-${c}`} className={className} style={style} title={name} />
    )
  }
  return (
    <figure className="number-grid">
      <figcaption>
        {label} <small>{rows} × {cols}</small>
      </figcaption>
      <div className={wave ? 'ng-cells wave' : revealed === undefined ? 'ng-cells' : revealed ? 'ng-cells revealed' : 'ng-cells veiled'} style={{ gridTemplateColumns: `${rowNames ? 'auto ' : ''}repeat(${cols}, ${cell}px)`, gridTemplateRows: colNames && 'auto', gridAutoRows: `${cell}px` }}>
        {colNames && (
          <>
            {rowNames && <span />}
            {colNames.map((n, c) => (
              <span key={c} className="ng-col-name" style={hue(c, tokens === 'cols' || tokens === 'both')}>
                <span>{wordLabel(n)}</span>
              </span>
            ))}
          </>
        )}
        {Array.from({ length: rows }, (_, r) => (
          <Fragment key={r}>
            {rowNames && (
              <span className="ng-row-name" style={hue(r, tokens === 'rows' || tokens === 'both')}>
                {wordLabel(rowNames[r])}
              </span>
            )}
            {Array.from({ length: cols }, (_, c) => renderCell(r, c))}
          </Fragment>
        ))}
      </div>
    </figure>
  )
}
